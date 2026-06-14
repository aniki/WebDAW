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

| Technique | Bénéfice |
|---|---|
| `meterStore` séparé | Les writes 60fps (meters, playhead) ne re-rendent pas les vues musicales |
| MIDI hot path synchrone | `onmidimessage` → `engine.noteOn` sans aucun setState ni await |
| Latence MIDI via rAF | Le readout de latence est poussé vers React au maximum 60fps, jamais dans le hot path |
| `maxPolyphony = 32` | Évite le voice stealing lors de répétitions rapides d'accords |
| NoteOff à T+8ms, NoteOn à T+16ms | Garantit l'ordre audio lors de ré-attaques rapides |
| Voice pre-warm | 8 voix silencieuses pré-allouées → zéro latence d'allocation sur les premiers accords |
| Canvas pour les visualiseurs | Scope et Spectrum lisent les Analysers via rAF, pas de state React impliqué |

---

## Dépendances principales

| Package | Rôle |
|---|---|
| `react` / `react-dom` | UI |
| `tone` | Moteur audio (Web Audio API wrappers, Transport, instruments) |
| `zustand` | State management |
| `vite` | Bundler / dev server |
| `typescript` | Typage statique |
