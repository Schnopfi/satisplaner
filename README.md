# SatisPlaner v2 — Satisfactory 1.0 Power & Item Planer

Ein modernes, schnelles Web-Tool ohne Build-Step zur Planung von **Stromproduktion und kompletten Produktionsketten** in *Satisfactory 1.0* — im FICSIT-Telemetry-Design.

- **Repository:** `https://github.com/Schnopfi/satisplaner` *(Live-URL nach Veröffentlichung)*
- **Architektur:** Reines HTML / CSS / Vanilla JS (`<script defer>`, kein Node/npm/Build-Step nötig, läuft über `http://` und direkt per `file://`).

## Highlights in v2

### Phase 1: Power Planer (erweitert)
- **Atomkraft (Uran, Plutonium & Ficsonium):**
  - *Encased Uranium Cell* vs. *Infused Uranium Cell (Alt)*, *Uranium Fuel Rod* vs. *Uranium Fuel Unit (Alt)*
  - Abfall-Strategien: Lagern, **Plutonium recyceln & sinken (Zero Waste)**, **Plutonium verbrennen** oder **Tier-9 Ficsonium Full Loop (0 Waste)**
  - Exakte Saldierung interner Recycling-Loops (Schwefelsäure, Wasser aus Non-Fissile Uranium, Dark Matter Residue)
  - Füllzeit-Berechnung für Industrial Storage Container bei Abfalllagerung
- **Öl / Treibstoff (6 Pfade):** Standard Fuel, *Diluted Fuel (Alt)*, Turbofuel, *Turbo Blend Fuel (Alt)*, Rocket Fuel und *Nitro Rocket Fuel (Alt Meta)* inkl. Nebenprodukten (*Polymer Resin*, *Compacted Coal* + Bonus-Kohlekraftwerk-Hinweis)
- **Kohlekraft:** Standard-Kohle & *Compacted Coal (Alt)* inkl. Wasserextraktoren und Pipelines
- **Effizienz-Vergleich:** Alle Strategien direkt für deine aktuellen Nodes vergleichen und per 1-Klick übernehmen

### Phase 2: Item Planer (live!)
- **Multi-Target Factory Planner:** Beliebig viele Ziel-Items pro Minute kombinieren (z. B. *Heavy Modular Frame*, *Supercomputer*, *Turbo Motor*, Space-Elevator-Teile)
- **Alternate-Rezepte frei wählbar:** Pro aktivem Zwischenprodukt zwischen Standard- und Alternate-Rezepten umschalten (inkl. Zyklusschutz bei *Recycled Plastic / Rubber*)
- **Live Power-Grid-Link Banner:** Vergleicht den Strombedarf deiner Item-Fabrik live gegen die Netto-Leistung deines Power Planers — mit Surplus-/Defizit-Balken und Direkt-Sprung
- **Fertige Item-Presets:** Schneller Einstieg für typische Mid-/Endgame-Fabriken

### Neue v2 Engineering-Features (Power & Item Planer)
- **Interaktiver, ziehbarer Graph-Canvas:**
  - Drag & Drop von Maschinen-Nodes (Maus & Touch) mit optionalem Snap-to-Grid (20px)
  - Pan & Zoom (Mausrad, +/−/100%, Fit-to-View) sowie Fullscreen-Modus
  - Farbcodierte animierte SVG-Kanten (Förderband Orange, Fluid Cyan, Recycling Grün, Radioaktiv Rot) mit Rate- & Band/Rohr-Pills
  - Klick-Highlight für Upstream-/Downstream-Ketten, Live-Minimap & **Export als Standalone-SVG**
  - **Inline-Node-Popover:** Taktung (%) und Somersloops direkt am Knoten übersteuern (Overrides)
- **Optimales Overclocking & Somersloops:**
  - Modi: *Standard (100%)*, *Benutzerdefiniert*, *Optimal Gleichmäßig* (stromsparendes Underclocking über `P ~ c^1.321928`) und *Optimal Kompakt* (minimale Maschinenanzahl ≤ 250%)
  - **Somersloop-Skalierung** nach Satisfactory 1.0 (bis `2×` Output bei `4×` Stromverbrauch)
  - **Peak vs. Avg MW** (Teilchenbeschleuniger & Quanten-Encoder) inkl. Empfehlung für *Power Storage*-Batterien
  - **AWESOME Sink Punkte/min** für versenkte Brennstäbe und Ziel-Items
- **Welt-Map-Limit-Balken:** Zeigt pro Rohstoff die Auslastung gegenüber den globalen Satisfactory-1.0-Kapazitäten (Warnung >75%, Gefahr >100%)
- **Baukosten-Einkaufsliste:** Summiert alle Baumaterialien sämtlicher Gebäude & Kraftwerke
- **Interaktive Bau-Checkliste:** Nodes Schritt für Schritt abhaken — mit Fortschrittsbalken, Filtern (*Alle / Offen / Fertig*) und Synchronisation mit dem Graph-Canvas
- **Share-URL, JSON Export/Import & Markdown:**
  - Komplette Planung über `#plan=...` URL-Hash teilen
  - JSON-Datei exportieren/importieren (`satisplaner-plan.json`)
  - Formatierter Markdown-Bauplan für die Zwischenablage
  - Automatische Migration bestehender `satisplaner_v1_state`-Daten nach `satisplaner_v2_state`
  - **Tastenkürzel:** `1` = Power Planer, `2` = Item Planer

## Starten

Kein Node.js oder Build-Tool erforderlich!

- **Option A (empfohlen):** `start.bat` doppelklicken — startet einen lokalen Python-Server und öffnet `http://localhost:8765`.
- **Option B:** `index.html` direkt im Browser öffnen (funktioniert ohne CORS-Fehler).
- **Option C (Terminal):**
  ```powershell
  python -m http.server 8765 --bind 127.0.0.1
  ```

## Tests

Öffne `tests/test.html` im Browser (oder `http://localhost:8765/tests/test.html`), um alle mathematischen Unit-Tests für `gameData`, `powerCalculator`, `itemRecipes` und `itemCalculator` auszuführen.
