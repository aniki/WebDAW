# WebSynth — Architecture

## Vue d'ensemble

WebSynth est une DAW web single-page construite avec **React 18 + Vite + TypeScript**. L'interface et le moteur audio sont intentionnellement découplés : le rendu React ne touche jamais au thread audio, et le thread audio ne touche jamais au DOM.

```
┌─────────────────────────────────────────────────────┐
│                   React (main thread)               │
│  ┌──────────────┐   ┌──────────────────────────┐   │
│  │ projectStore │   │       Views / Shell       │   │
│  │  (Zustand)   │◄──│  SeqView, SynthView, ...  │   │
│  └──────┬───────┘   └──────────────────────────┘   │
│         │ useAudioSync / useMidi                    │
│  ┌──────▼───────┐   ┌──────────────┐               │
│  │  AudioEngine │   │  meterStore  │◄── rAF loop   │
│  │  (Tone.js)   │──►│  (Zustand)   │               │
│  └──────┬───────┘   └──────────────┘               │
└─────────┼───────────────────────────────────────────┘
          │ AudioNode graph
┌─────────▼───────────────────────────────────────────┐
│              Web Audio API (audio thread)            │
│  Track channels → master FX chain → destination     │
└─────────────────────────────────────────────────────┘
```

---

## État (src/state/)

### projectStore.ts — source de vérité unique

Store Zustand contenant tout l'état musical. Toute modification passe par des actions typées ; jamais de mutation directe.

**Données principales :**

| Champ | Type | Description |
|---|---|---|
| `tracks` | `Track[]` | Toutes les pistes (5 par défaut) |
| `presets` | `SynthPreset[]` | Banque de presets synth (8) |
| `selectedPresetId` | `string` | Preset actif dans SynthView |
| `selectedTrackId` | `string \| null` | Piste ouverte dans Piano Roll / Beat |
| `currentView` | `ViewId` | Vue active (`seq`, `synth`, `set`, `roll`, `beat`) |
| `transport` | `Transport` | BPM, swing, loop, playing, recording |
| `master` | `Master` | Reverb, delay, drive, width, masterDb |
| `settings` | `Settings` | patternLen, signature, accent, metronome |

**Modèle de piste (union discriminée) :**

```ts
type TrackContent =
  | { type: "synth"; presetId: string; notes: Note[] }
  | { type: "drum";  lanes: DrumLane[]; editor: "808" | "pads"; selectedLane: string }
```

Les pistes synth portent leur mélodie (`Note[]` : pitch, start, length, velocity en steps 1/16). Les pistes drum portent un kit complet : chaque `DrumLane` a ses propres steps, vélocités, paramètres (tone, decay, level) et mute.

**Actions MIDI-roll :**
- `addNote / removeNote / updateNote(trackId, …)` — édition piano roll
- `toggleLaneStep / setLaneParam / toggleLaneMute / setLaneVelocity` — édition beat
- `openTrack(id)` — dispatche vers `roll` ou `beat` selon le type
- `backToRack()` — retour au Channel Rack

### meterStore.ts — valeurs audio-rate

Store Zustand séparé mis à jour à 60fps par le moteur (via `requestAnimationFrame`). Contient : `playhead`, `trackLevels[]`, `masterL/R`, `position`, `midiConnected`, `midiQueueMs`, `midiHwMs`.

Séparation critique : les writes 60fps ne déclenchent un re-render que sur les composants abonnés aux meters (Transport, VUMeter), pas sur toute l'arborescence React.

### types.ts

Toutes les interfaces et types du domaine : `Track`, `TrackContent`, `Note`, `DrumLane`, `DrumKind`, `SynthPreset`, `Transport`, `Master`, `Settings`, `ViewId`, `AccentId`, `SignatureId`, etc.

---

## Moteur audio (src/audio/)

### engine.ts — AudioEngine singleton

Singleton instancié une fois, jamais avant le premier geste utilisateur (politique autoplay navigateur).

**Chaîne master :**
```
masterIn (Gain)
  → Distortion (Drive)
  → FeedbackDelay
  → Reverb
  → StereoWidener (Width)
  → Limiter (−1 dBFS)
  → Volume (masterDb)
  → Meter (L/R) + Analyser (waveform) + Analyser (FFT)
  → destination
```

**Par piste (TrackNodes) :**
```
SynthInstrument.output  ─┐
                          ├→ Channel (volume, pan, mute, solo) → masterIn
DrumVoice × N (lanes)  ──┘
```

**Scheduler :** `Tone.Transport.scheduleRepeat("16n")` lit l'état du store à chaque step (pas de binding réactif — lecture directe via `getState()`). Pour les pistes synth, chaque `note.start === step` déclenche un `triggerAttackRelease` avec pitch, durée et vélocité. Pour les kits, chaque `lane.steps[step]` déclenche le DrumVoice correspondant.

**Méthodes clés :**
- `ensureStarted()` — initialise tout le graphe audio (idempotent)
- `syncFromStore()` — pousse BPM, volumes, mutes, solos, presets vers les nœuds Tone
- `refreshPreset(preset)` — met à jour les instruments qui utilisent ce preset en live
- `warmupPreview()` — pré-alloue 8 voix MonoSynth silencieuses pour éviter la latence d'allocation au premier accord
- `trackNoteOn/Off(trackId, note)` — joue via le synth de la piste (piano roll)
- `auditionLane(trackId, laneId)` — déclenche une voix drum (pads)

### synth.ts — SynthInstrument

```
PolySynth(MonoSynth, maxPolyphony=32)
  → Filter (post, type LP/BP/HP/NOTCH)
  → output (connecté au Channel de la piste)

LFO → Filter.frequency (ou Pitch/Amp/Pan selon preset)
```

Le preset contrôle : wave OSC A/B, octave, detune, level, unison (fat oscillator), spread, glide, enveloppe ADSR amp, filtre (cutoff, reso, envAmt, keyTrk, drive), LFO (wave, rate, depth, phase, dest, sync), FX (drive, reverb, delay, chorus), noise.

`update(preset)` applique les changements en temps réel sur les voix actives.

### drums.ts — createDrumVoice(kind)

Fabrique synthétisant chaque voix de batterie :

| Kind | Synthèse |
|---|---|
| `kick` | `MembraneSynth` (pitch sweep) |
| `snare` | `NoiseSynth` + `BiquadFilter` BP |
| `clap` | `NoiseSynth` + `BiquadFilter` HP |
| `hat_c` | `MetalSynth` + `BiquadFilter` HP tight |
| `hat_o` | `MetalSynth` + `BiquadFilter` HP loose |
| `perc` | `MetalSynth` tonique |

Chaque `DrumVoice` expose `.output` (Tone.Gain) et `.trigger(time, vel)`.

### presets.ts

8 presets inclus : `Deep Reese` (bass), `Crystal Pluck`, `Aurora Warm` (pad), `Neon Arp 16`, `Hollow Keys`, `Vapor Lead`, `Sub Sine`, `Glass Bells`. Exportés en tableau `PRESETS[]` et en map `PRESETS_BY_ID` pour lookup O(1) dans le scheduler.

### useAudioSync.ts

Hook monté une fois dans `App`. Abonnements Zustand → appels engine :
- `tracks / master / bpm / swing / loop` changent → `engine.syncFromStore()`
- `presets / selectedPresetId` changent → `engine.refreshPreset()`
- `transport.playing` change → `engine.play()` / `engine.pause()`

Exporte aussi `startAudio()` : unique point d'entrée pour démarrer l'AudioContext depuis un geste utilisateur.

### useMidi.ts

Hook monté dans `App`. Utilise `navigator.requestMIDIAccess()`.

**Hot path entièrement synchrone** pour éviter que les re-renders React ne retardent le handler MIDI :
1. `onmidimessage` : lecture de `e.data` → `engine.noteOn/Off` — aucun setState
2. Mesure de latence (`performance.now() - e.timeStamp`) accumulée dans un local, poussée vers `meterStore` uniquement via `requestAnimationFrame`

**Scheduling :** NoteOn à `Tone.now() + 16ms`, NoteOff à `Tone.now() + 8ms`. Le gap de 8ms garantit l'ordre NoteOff → NoteOn lors de répétitions rapides d'accords, même quand les messages MIDI arrivent dans la même milliseconde.

Hot-plug géré via `access.onstatechange`.

---

## Composants (src/components/)

Tous les composants interactifs utilisent l'**API Pointer Events** (touch-safe, avec `setPointerCapture`) plutôt que la souris ou le touch natif.

| Composant | Description |
|---|---|
| `Knob` | Arc SVG interactif, drag vertical, double-clic reset |
| `Fader` / `HFader` | Fader vertical / horizontal |
| `VUMeter` / `VUMeterH` | Segments LED vertical / horizontal |
| `StepRow` | Rangée de steps cliquables avec highlight playhead |
| `Pad` | Pad MPC avec glow et `onTrigger` |
| `ADSRGraph` | Courbe ADSR SVG avec gradient |
| `Keyboard` | Clavier jouable (pointer + clavier physique via `e.code`) |
| `Scope` / `Spectrum` | Canvas temps réel (waveform / FFT) |
| `MiniPianoRoll` | SVG miniature de mélodie (aperçu Channel Rack) |
| `MiniBeatGrid` | SVG miniature de grille rythmique multi-voix |
| `Segmented` / `Toggle` | Contrôles de sélection |

`useDragValue` : hook interne, drag Pointer Events avec axe, sensibilité, callback reset.

---

## Vues (src/views/)

### SeqView — Channel Rack

Vue d'ensemble : chaque piste affiche un aperçu miniature (`MiniPianoRoll` ou `MiniBeatGrid`). Les contrôles (mute, solo, pan, volume, VU) sont accessibles sans quitter la vue. Clic sur l'aperçu ou le nom → `openTrack(id)` → navigation vers Piano Roll ou Beat Sequencer.

### PianoRollView

Éditeur de mélodie lié à `selectedTrackId`. Grille 49 rangées (C2–C6), 16 colonnes (steps 1/16).

- **Clic grille** → `addNote` + son joué
- **Clic note** → `removeNote` + son joué
- **Drag note** → déplacement (pitch + step) avec son suivi en temps réel
- **Drag bord droit** → `updateNote` (durée)
- **Lane vélocité** → drag vertical sur chaque note
- **Touches clavier gauche** → `trackNoteOn/Off` via le synth de la piste

Playhead live via `meterStore.playhead`.

### BeatView

Éditeur de kit drum lié à `selectedTrackId`. Toggle **808 ⇄ Pads** sur la même source (`lanes[]`).

- **808** : rangées TR-style avec bézels colorés par groupe de 4, knobs Tone/Decay/Level, mute par voix, highlight playhead
- **Pads** : grille 4×4, séquenceur de la lane sélectionnée (step toggle / drag vélocité), pattern matrix (toutes les lanes en miniature)

### SynthView

Édition live du preset sélectionné via `updatePreset`. Modules : Oscillateurs (OSC A + B, mix, unison, glide), Filtre (type + cutoff + reso + envAmt), Enveloppe ADSR (avec graphe), LFO (wave + rate + depth + destination), Effets (drive, reverb, delay, chorus), Visualiseur (oscilloscope + spectre).

Dropdown preset contextuel (s'ouvre sous la barre, fermeture au clic extérieur).

Clavier pleine largeur (5 octaves C2–C7, mapping physique sur C4 via `e.code`).

### SettingsView

Tempo (knob), signature rythmique, longueur de pattern, metronome, swing. Sélection de couleur d'accent (5 thèmes) appliquée en temps réel via CSS custom properties (`--accent`, `--accent-bright`, `--accent-glow`, `--accent-glow-soft`).

---

## Shell (src/shell/)

### NavRail

Navigation verticale : **Seq · Synth · Setup** uniquement. Piano Roll et Beat Sequencer sont des éditeurs contextuels (pas de nav directe), avec bouton « ← Rack » pour revenir.

### Transport

Barre supérieure : brand, boutons transport (Rec / Stop / Play / Loop), readouts (Tempo, Position, Sig, Pattern), VU master L/R, master dB, settings. Affiche le readout MIDI (latence totale en ms) quand un périphérique est connecté.

---

## Thèmes et CSS

Tokens de design dans `src/styles/tokens.css` (variables CSS `:root`). Styles globaux dans `src/styles/global.css` (grilles, panels, transport, composants).

5 accents switchables au runtime : `cyan`, `violet`, `mint`, `amber`, `pink`. Les variables `--accent*` sont écrites directement sur `document.documentElement.style` (pas de classe CSS) pour une mise à jour instantanée sans re-render.

---

## Performance et latence

Cette section documente les problèmes de latence et de drops audio rencontrés et résolus, avec les causes racines, les fichiers concernés et les symptômes permettant de les rediagnostiquer.

---

### Problème 1 — Re-renders React bloquant le handler MIDI

**Fichier :** `src/audio/useMidi.ts`

**Symptôme :** Notes MIDI perdues aléatoirement, surtout en jeu rapide. Fréquence variable selon la charge de l'interface.

**Cause :** Le navigateur a un seul thread JS. `onmidimessage` et React partagent ce thread. Si un handler MIDI appelait `setState` (ou Zustand `set()`), cela déclenchait un re-render React synchrone. Les messages MIDI suivants attendaient en file pendant ce render — certains étaient retardés ou traités trop tard.

**Solution :** Le hot path MIDI est entièrement synchrone. `onmidimessage` → `engine.noteOn()` sans aucun appel React. La mesure de latence est accumulée dans une variable locale (`pendingQueue`, `pendingHw`) et poussée vers `meterStore` uniquement via `requestAnimationFrame` (max 60fps, complètement découplé des notes).

```
onmidimessage
  ├─ engine.noteOn()          ← synchrone, aucun setState
  └─ pendingQueue = ...       ← accumulation locale, pas de store
      └─ rAF → meterStore.setMidiLatency()   ← découplé, max 60fps
```

**Règle à ne pas casser :** Ne jamais appeler `set()` d'un store Zustand (ni `setState` React) depuis `onmidimessage` directement.

---

### Problème 2 — `await startAudio()` dans le hot path

**Fichier :** `src/audio/useMidi.ts`, `src/audio/useAudioSync.ts`

**Symptôme :** Légère latence perçue sur chaque note, plus marquée au début de la session.

**Cause :** L'ancienne version appelait `await startAudio()` à chaque `noteOn`. Même quand l'AudioContext était déjà démarré, l'`await` ajoutait un tick de microtask (~0.1ms), et `engine.ensureStarted()` vérifiait inutilement l'état à chaque note.

**Solution :** Vérification synchrone de `engine.isStarted` avant d'entrer dans le hot path. Si l'audio n'est pas démarré, `startAudio()` est appelé en fire-and-forget et la première note est sacrifiée (cas extrêmement rare en pratique : l'audio est démarré dès le premier Play ou la première frappe clavier).

```ts
// useMidi.ts — hot path
if (!engine.isStarted) { startAudio(); return; }  // sacrifie la 1ère note
engine.noteOn(note, vel, audioTime);               // synchrone
```

---

### Problème 3 — Drops en polyphonie : voice stealing

**Fichiers :** `src/audio/synth.ts`, `src/audio/useMidi.ts`

**Symptôme :** Notes systématiquement perdues lors de répétitions rapides d'accords (ex. accord de 3 notes répété 4–5 fois/seconde). Pire avec les presets à longue release.

**Cause :** `PolySynth` gère un pool de voix `MonoSynth`. Une voix reste allouée pendant toute la durée de sa release (enveloppe encore active). Avec `maxPolyphony = 12` et un accord de 3 notes ayant une release de 0.5s, répété 5 fois/seconde :
- Après 2 secondes → 5 accords × 3 voix = 15 voix en cours de release
- Le pool de 12 est épuisé → Tone.js vole la voix la plus ancienne (voice stealing)
- Le vol peut couper une note en cours ou empêcher la nouvelle de sonner

**Solution :** `maxPolyphony = 32` dans `SynthInstrument` (`src/audio/synth.ts`). Avec 32 voix, un accord de 3 notes avec 0.5s de release peut être répété ~10 fois/seconde avant d'atteindre la limite — au-delà de ce qu'un musicien peut physiquement jouer.

```ts
// synth.ts
this.poly = new Tone.PolySynth(Tone.MonoSynth);
this.poly.maxPolyphony = 32;  // était 12 — insuffisant pour jeu rapide avec release longue
```

**À surveiller :** Si des drops réapparaissent avec des presets à release très longue (> 1s) et du jeu extrêmement rapide, augmenter encore `maxPolyphony` ou réduire la release du preset.

---

### Problème 4 — Drops en polyphonie : allocation paresseuse des voix

**Fichiers :** `src/audio/engine.ts` (`warmupPreview`)

**Symptôme :** Les premières notes d'une session (avant toute note jouée) sont parfois perdues, surtout les accords. N'arrive qu'une fois par preset chargé.

**Cause :** Tone.js `PolySynth` crée ses voix `MonoSynth` de façon paresseuse — à la première demande. Créer un `MonoSynth` implique de créer plusieurs `AudioNode` Web Audio, ce qui prend ~2–5ms. Si plusieurs notes d'un accord demandent simultanément une nouvelle voix, certaines arrivent trop tard pour leur heure schedulée et sont droppées silencieusement.

**Solution :** `warmupPreview()` dans `engine.ts`, appelé à chaque création d'un `SynthInstrument` preview. Déclenche 8 notes silencieuses (vélocité 0.0001) 50ms dans le futur pour pré-allouer les voix sans son audible.

```ts
// engine.ts
private warmupPreview() {
  const t = Tone.now() + 0.05;
  for (let i = 0; i < 8; i++) {
    this.preview.triggerAttackRelease("C4", 0.001, t, 0.0001);
  }
}
```

---

### Problème 5 — Confusion NoteOff / NoteOn lors de répétitions rapides

**Fichier :** `src/audio/useMidi.ts`

**Symptôme :** Lors de répétitions très rapides du même accord, certaines notes ne sonnent pas ou sonnent étrangement (déclenchement sur une voix en cours de release).

**Cause :** Avec un lookahead unique (ex. `Tone.now() + 10ms`) pour NoteOff et NoteOn, lors d'une répétition rapide les événements se retrouvent schedulés au même instant audio. Le `PolySynth` peut recevoir un NoteOn pour C4 alors que le NoteOff de C4 n'a pas encore été traité par le thread audio — il essaie de déclencher C4 sur une voix qui se croit encore active.

**Solution :** Lookahead asymétrique : NoteOff à `T+8ms`, NoteOn à `T+16ms`. Le gap de 8ms garantit que la release est toujours amorcée avant la nouvelle attaque, même si les messages MIDI arrivent dans la même milliseconde JS. Ces valeurs restent dans le buffer hardware (typiquement 10–20ms), donc aucune latence perçue supplémentaire.

```ts
// useMidi.ts
engine.noteOn(note, vel, Tone.now() + 0.016);   // NoteOn : T+16ms
engine.noteOff(note,      Tone.now() + 0.008);   // NoteOff : T+8ms → toujours avant le NoteOn suivant
```

**À surveiller :** Si le buffer hardware est inférieur à 16ms (carte son pro avec petit buffer), le NoteOn serait schedulé dans le passé et Tone.js le jouerait immédiatement — ce qui est acceptable. Le risque inverse (NoteOff après NoteOn) disparaît dès que le buffer est ≥ 16ms.

---

### Récapitulatif des décisions de performance

| Technique | Fichier | Bénéfice |
|---|---|---|
| `meterStore` séparé | `src/state/meterStore.ts` | Writes 60fps sans re-render des vues musicales |
| MIDI hot path synchrone | `src/audio/useMidi.ts` | Zéro overhead React dans `onmidimessage` |
| Latence MIDI via rAF | `src/audio/useMidi.ts` | Readout découplé des notes (max 60fps) |
| `maxPolyphony = 32` | `src/audio/synth.ts` | Évite le voice stealing en jeu rapide |
| NoteOff T+8ms / NoteOn T+16ms | `src/audio/useMidi.ts` | Ordre garanti pour ré-attaques rapides |
| Voice pre-warm (8 voix) | `src/audio/engine.ts` | Zéro latence d'allocation sur premiers accords |
| Canvas pour visualiseurs | `src/components/Visualizers.tsx` | Scope/Spectrum via rAF, pas de state React |

---

## Dépendances principales

| Package | Rôle |
|---|---|
| `react` / `react-dom` | UI |
| `tone` | Moteur audio (Web Audio API wrappers, Transport, instruments) |
| `zustand` | State management |
| `vite` | Bundler / dev server |
| `typescript` | Typage statique |
