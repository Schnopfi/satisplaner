# SatisPlaner — Satisfactory 1.0 Power & Item Planer

Ein modernes, schnelles Web-Tool ohne Build-Step zur Planung von **Stromproduktion und Produktionsketten** in *Satisfactory 1.0*.

## Schritt 1: Power Planer (fertig)

Gib deine verfügbaren Ressourcen-Nodes ein (Reinheit, Miner/Extraktor, Overclocking, Förderband-/Pipeline-Limit) und erhalte sofort eine vollständige Auswertung:

- **Atomkraft (Uran, Plutonium & Ficsonium):**
  - Uran-Kette: *Encased Uranium Cell* vs. *Infused Uranium Cell (Alt)*, *Uranium Fuel Rod* vs. *Uranium Fuel Unit (Alt)*
  - Abfall-Strategien: Lagern, **Plutonium recyceln & sinken (Zero Waste)**, **Plutonium verbrennen** oder **Tier-9 Ficsonium Full Loop (0 Waste)**
  - Exakte Saldierung interner Recycling-Loops (Schwefelsäure, Wasser aus Non-Fissile Uranium, Dark Matter Residue)
  - Füllzeit-Berechnung für Industrial Storage Container bei Abfalllagerung
- **Öl / Treibstoff (6 Pfade):**
  - Standard Fuel, *Diluted Fuel (Alt)*, Turbofuel, *Turbo Blend Fuel (Alt)*, Rocket Fuel und *Nitro Rocket Fuel (Alt Meta)*
  - Inklusive Nebenprodukte (*Polymer Resin*, *Compacted Coal* inkl. Bonus-Kohlekraftwerk-Hinweis)
- **Kohlekraft:**
  - Standard-Kohle & *Compacted Coal (Alt)* inkl. Wasserextraktoren und Pipelines
- **Weitere Features:**
  - **Exakte Overclocking-Berechnung** nach Satisfactory 1.0 (`P(c) = P_base * (c/100)^1.321928`, linear bei Generatoren) inkl. Power-Shard-Bedarf
  - **Belt-/Pipe-Cap-Warnungen**, falls ein Miner/Extraktor mehr fördert als das gewählte Band bzw. Rohr transportiert
  - **Zwischenprodukte ↔ Bis zu Rohstoffen aufschlüsseln** (rekursive Zerlegung inklusive zusätzlicher Sub-Fabrik-Gebäude & -Strom)
  - **Interaktives Flussdiagramm** der gesamten Produktionskette
  - **Effizienz-Vergleich** aller alternativen Rezept-Strategien für genau deine aktuellen Nodes mit 1-Klick-Übernahme
  - **Presets**, **DE/EN-Sprachumschalter**, **LocalStorage-Autosave** und **Bauplan-Export (Markdown)**

## Schritt 2: Item Planer (Roadmap)

- Ziel-Items pro Minute definieren (z. B. *Heavy Modular Frame*, *Supercomputer*, Projekt-Teile)
- Auswahl eigener Alternate-Rezepte pro Schritt
- Multi-Output-Fabrikplanung und direkte Verknüpfung mit dem Power Planer

## Starten

Kein Node.js oder Build-Tool erforderlich!

- **Option A (empfohlen):** `start.bat` doppelklicken — startet einen lokalen Python-Server und öffnet `http://localhost:8765`.
- **Option B:** `index.html` direkt im Browser öffnen (funktioniert ohne CORS-Fehler).
- **Option C (Terminal):**
  ```powershell
  python -m http.server 8765
  ```

## Tests

Öffne `tests/test.html` im Browser (oder `http://localhost:8765/tests/test.html`), um alle mathematischen Unit-Tests der Berechnungs-Engine auszuführen.
