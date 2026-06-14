# WebSynth

DAW web avec interface néon/futuriste — séquenceur, synthétiseur soustractif, boîte à rythmes 808, piano roll et clavier MIDI. Construit avec React 18, TypeScript, Vite et Tone.js.

## Fonctionnalités

**Channel Rack**
- Vue d'ensemble de toutes les pistes avec aperçus miniatures en temps réel
- Mini piano roll par piste synth, grille rythmique par piste drum
- Mute / Solo / Pan / Volume par piste, VU-mètres live
- Clic sur une piste → ouverture de l'éditeur dédié

**Piano Roll**
- Ajout de notes au clic, suppression au clic sur une note existante
- Drag pour déplacer (pitch + position), drag du bord droit pour la durée
- Lane de vélocité éditable par drag vertical
- Touches du clavier affiché jouables (son via le synth de la piste)
- Notes jouées en temps réel lors de l'édition

**Beat Sequencer**
- Kit de batterie multi-voix (Kick, Snare, Clap, Hi-hat fermé/ouvert, Perc)
- Mode **808** : rangées TR-style avec knobs Tone / Decay / Level par voix
- Mode **Pads** : grille MPC 4×4 + séquenceur de la voix sélectionnée + matrix
- Les deux modes partagent la même source de données
- Mute par voix, playhead live

**Synthétiseur**
- Oscillateur fat (unison / spread) avec formes d'onde sine / tri / saw / sqr
- Filtre post LP / BP / HP / NOTCH avec enveloppe et key tracking
- Enveloppe ADSR avec graphe interactif
- LFO (wave, rate, depth, phase) routé vers Cutoff / Pitch / Amp / Pan
- Effets par preset : Drive, Reverb, Delay, Chorus
- Oscilloscope et spectre FFT en temps réel
- Dropdown de sélection de preset contextuel
- Clavier 5 octaves jouable à la souris et au clavier physique

**Transport**
- BPM, swing, time signature, loop
- Chaîne master : Drive → Delay → Reverb → Width → Limiter
- VU-mètre master L/R

**MIDI**
- Connexion automatique de tous les périphériques MIDI (hot-plug)
- Scheduling avec lookahead pour éliminer les drops en polyphonie
- Readout de latence (queue JS + buffer hardware) dans le transport

**Thèmes**
- 5 couleurs d'accent switchables en temps réel : Cyan, Violet, Mint, Amber, Pink

## Installation

```bash
npm install
npm run dev      # Démarre le serveur de développement → http://localhost:5173
npm run build    # Vérification TypeScript + build production
```

L'audio démarre au premier geste utilisateur (Play, frappe de touche ou note MIDI) — comportement imposé par la politique autoplay des navigateurs.

## Raccourcis clavier

Le clavier physique joue le synthétiseur sélectionné à partir de C4 (mapping sur position physique, compatible QWERTY et AZERTY) :

```
Touches blanches :  Q  S  D  F  G  H  J  K  L
Touches noires   :    Z  E     T  Y  U
                  C  C# D  D# E  F  F# G  G# A  A# B
```

## Compatibilité

| Navigateur | Audio | MIDI |
|---|---|---|
| Chrome / Edge | Oui | Oui (natif) |
| Firefox | Oui | Partiel (extension requise) |
| Safari | Oui | Non |

Optimisé pour iPad et desktop. Interface responsive à partir de 768px.

## Stack technique

- **React 18** + **TypeScript** + **Vite**
- **Tone.js** — moteur audio : PolySynth, MembraneSynth, NoiseSynth, MetalSynth, Transport, analyseurs
- **Zustand** — state management (deux stores : `projectStore` et `meterStore`)
- **Web MIDI API** — intégration clavier MIDI
- **Pointer Events API** — interactions touch-safe (knobs, faders, piano roll, pads)

Pour le détail de l'architecture, voir [documentation/ARCHITECTURE.md](documentation/ARCHITECTURE.md).
