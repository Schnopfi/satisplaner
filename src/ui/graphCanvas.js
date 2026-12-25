(function (root) {
  'use strict';

  const NODE_WIDTH = 248;
  const COL_GAP = 128;
  const ROW_GAP = 32;
  const WORLD_PADDING = 72;
  const GRID_SIZE = 20;
  const MIN_ZOOM = 0.25;
  const MAX_ZOOM = 2.0;
  const DRAG_THRESHOLD = 4;

  // Preserve camera, toggles, selection, and open popover per graphId across re-renders
  const viewStateByGraphId = new Map();

  const STAGE_ORDER = {
    source: 0, sources: 0, raw: 0, mining: 0, miner: 0, miners: 0,
    extract: 0, extraction: 0, extractors: 0, input: 0, inputs: 0, water: 0, ore: 0, ores: 0,
    acid: 10, acids: 10, refining: 10, refinery: 10, refine: 10,
    smelt: 10, smelting: 10, ingot: 10, ingots: 10,
    oil: 12, petro: 12, fuel_prep: 14,
    cells: 20, cell: 20, uranium_cell: 20, uranium_cells: 20, basic: 20,
    part: 22, parts: 22, intermediate: 25, intermediates: 25, supply: 25, supplies: 25, sub: 25,
    electronics: 30, advanced: 32,
    rods: 40, rod: 40, uranium_rod: 40, uranium_rods: 40, fuel: 40,
    turbofuel: 42, rocket: 44, rocket_fuel: 44,
    recycling: 50, recycle: 50, reprocessing: 50, nfu: 52, waste_processing: 52,
    plutonium: 60, plutonium_cell: 60, plutonium_rod: 62, pu: 60,
    ficsonium: 70, fi: 70, quantum: 72, tier9: 72,
    reactor: 80, reactors: 80, generator: 80, generators: 80, power: 80, plant: 80, plants: 80,
    target: 82, targets: 82, output: 82, outputs: 82, final: 82,
    sink: 90, awesome_sink: 90, waste: 92, storage: 92, byproduct: 92, byproducts: 92
  };

  const KIND_COLORS = {
    source: '#fa9549',
    machine: '#38bdf8',
    generator: '#facc15',
    sink: '#c084fc',
    target: '#4ade80'
  };

  const EDGE_COLORS = {
    belt: '#fa9549',
    fluid: '#38bdf8',
    recycled: '#4ade80',
    radioactive: '#f87171'
  };

  const BUILDING_ICONS = {
    miner: '<path d="M12 2L4 7v2l8 5 8-5V7l-8-5zM4 13v4l8 5 8-5v-4l-8 5-8-5z"/>',
    oil_extractor: '<path d="M12 2s6 7.2 6 11a6 6 0 1 1-12 0c0-3.8 6-11 6-11z"/>',
    water_extractor: '<path d="M12 2s6 7.2 6 11a6 6 0 1 1-12 0c0-3.8 6-11 6-11z"/>',
    smelter: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
    foundry: '<path d="M3 18h18v2H3v-2zm2-4h14l-1.5-8h-11L5 14zm4-6h6v4H9V8z"/>',
    constructor: '<path d="M4 6h16v12H4V6zm4 4v4h8v-4H8z"/>',
    assembler: '<path d="M3 5h8v6H3V5zm10 0h8v6h-8V5zM3 13h18v6H3v-6z"/>',
    manufacturer: '<path d="M2 19h20v2H2v-2zm1-3V7l5 3V7l5 3V4h8v12H3z"/>',
    refinery: '<path d="M6 21V8l6-5 6 5v13H6zm3-9v3h6v-3H9z"/>',
    blender: '<path d="M5 4h14l-2 10H7L5 4zm4 12h6v5H9v-5z"/>',
    particle_accelerator: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3"/>',
    quantum_encoder: '<path d="M12 2l9 5v10l-9 5-9-5V7l9-5zm0 4.5L7.5 9v6L12 17.5l4.5-2.5V9L12 6.5z"/>',
    nuclear_power_plant: '<circle cx="12" cy="12" r="3"/><path d="M12 2a10 10 0 0 0-8.66 5l4.33 2.5A5 5 0 0 1 12 7V2zm8.66 5A10 10 0 0 1 22 12h-5a5 5 0 0 0-.67-2.5L20.66 7zM12 22a10 10 0 0 1-8.66-5l4.33-2.5A5 5 0 0 0 12 17v5z"/>',
    fuel_generator: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
    coal_generator: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
    awesome_sink: '<path d="M12 3v12m0 0l-5-5m5 5l5-5M4 19h16v2H4v-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    default: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3"/>'
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val, lang, maxDec) {
    if (!Number.isFinite(val)) return '0';
    const locale = lang === 'en' ? 'en-US' : 'de-DE';
    const d = maxDec !== undefined ? maxDec : (Math.abs(val) >= 10 ? 1 : 2);
    return val.toLocaleString(locale, { maximumFractionDigits: d });
  }

  function fmtMW(mw, lang) {
    if (!Number.isFinite(mw)) return '0 MW';
    const locale = lang === 'en' ? 'en-US' : 'de-DE';
    if (Math.abs(mw) >= 100000) {
      return `${(mw / 1000).toLocaleString(locale, { maximumFractionDigits: 2 })} GW`;
    }
    return `${mw.toLocaleString(locale, { maximumFractionDigits: 1 })} MW`;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function snapVal(val, enabled) {
    return enabled ? Math.round(val / GRID_SIZE) * GRID_SIZE : Math.round(val);
  }

  function getLabels(lang, t) {
    const g = (t && t.graph) || {};
    const de = lang !== 'en';
    return {
      autoLayout: g.autoLayout || (de ? 'Auto-Layout' : 'Auto-Layout'),
      fit: g.fit || (de ? 'Einpassen' : 'Fit'),
      zoomIn: g.zoomIn || (de ? 'Vergrößern' : 'Zoom in'),
      zoomOut: g.zoomOut || (de ? 'Verkleinern' : 'Zoom out'),
      zoomReset: g.zoomReset || (de ? 'Auf 100% zurücksetzen' : 'Reset to 100%'),
      snap: g.snap || (de ? 'Raster' : 'Snap'),
      animate: g.animate || (de ? 'Fluss' : 'Flow'),
      exportSvg: g.exportSvg || (de ? 'SVG Export' : 'Export SVG'),
      fullscreen: g.fullscreen || (de ? 'Vollbild' : 'Fullscreen'),
      exitFullscreen: g.exitFullscreen || (de ? 'Vollbild beenden' : 'Exit fullscreen'),
      editNode: g.editNode || (de ? 'Node bearbeiten' : 'Edit node'),
      override: g.override || 'Override',
      clearOverride: g.clearOverride || (de ? 'Reset' : 'Clear Override'),
      markBuilt: g.markBuilt || (de ? 'Als gebaut' : 'Mark Built'),
      builtDone: g.builtDone || (de ? 'Gebaut' : 'Built'),
      clockPct: g.clockPct || (de ? 'Taktung (%)' : 'Clock (%)'),
      somersloops: g.somersloops || 'Somersloops',
      apply: g.apply || (de ? 'Übernehmen' : 'Apply'),
      close: g.close || (de ? 'Schließen' : 'Close'),
      empty: g.empty || (de ? 'Keine Produktions-Nodes zum Anzeigen vorhanden.' : 'No production nodes to display.'),
      legendBelt: g.legendBelt || (de ? 'Band' : 'Belt'),
      legendFluid: g.legendFluid || 'Fluid',
      legendRecycled: g.legendRecycled || (de ? 'Recycelt' : 'Recycled'),
      legendRadioactive: g.legendRadioactive || (de ? 'Radioaktiv' : 'Radioactive'),
      minimapHint: g.minimapHint || (de ? 'Klicken/Ziehen zum Navigieren' : 'Click/drag to navigate'),
      peak: g.peak || 'Peak',
      recycledTag: g.recycledTag || (de ? 'Recycelt' : 'Recycled'),
      noOverrideHint: g.noOverrideHint || (de ? 'Taktung & Somersloops anpassen.' : 'Adjust clock & Somersloops.'),
      sloopHint: g.sloopHint || (de ? 'Output ×{out} • Strom ×{pow}' : 'Output ×{out} • Power ×{pow}'),
      hintNoSlots: g.hintNoSlots || (de ? 'Keine Somersloop-Slots' : 'No Somersloop slots')
    };
  }

  function resolveBeltPipe(edge, logistics) {
    const gd = root.SatisPlaner && root.SatisPlaner.gameData;
    const isFluid = Boolean(edge.isFluid || (gd && gd.FLUIDS && gd.FLUIDS.has(edge.item)));
    const maxBelt = (logistics && logistics.maxBelt) || 'mk6';
    const maxPipe = (logistics && logistics.maxPipe) || 'mk2';

    if (gd && typeof gd.calcBeltPipeCount === 'function') {
      try {
        const res = gd.calcBeltPipeCount(edge.item, edge.rate, maxBelt, maxPipe);
        if (res && Number.isFinite(res.count)) return res;
      } catch (_err) {}
    }

    let beltCap = 1200;
    if (typeof maxBelt === 'number' && maxBelt > 0) beltCap = maxBelt;
    else if (gd && gd.BELTS && gd.BELTS[maxBelt]) beltCap = gd.BELTS[maxBelt].cap;

    let pipeCap = 600;
    if (typeof maxPipe === 'number' && maxPipe > 0) pipeCap = maxPipe;
    else if (gd && gd.PIPES && gd.PIPES[maxPipe]) pipeCap = gd.PIPES[maxPipe].cap;

    const cap = isFluid ? pipeCap : beltCap;
    const count = cap > 0 ? Math.max(1, Math.ceil((edge.rate || 0) / cap - 1e-9)) : 1;
    const tag = isFluid
      ? (typeof maxPipe === 'string' ? maxPipe.toUpperCase() : 'Pipe')
      : (typeof maxBelt === 'string' ? maxBelt.toUpperCase() : 'Belt');
    return { count, cap, isFluid, label: `${count}× ${isFluid ? 'Pipe' : 'Belt'} ${tag}` };
  }

  function getEdgeType(edge) {
    const gd = root.SatisPlaner && root.SatisPlaner.gameData;
    if (edge.isRadioactive) return 'radioactive';
    if (edge.isRecycled) return 'recycled';
    if (edge.isFluid || (gd && gd.FLUIDS && gd.FLUIDS.has(edge.item))) return 'fluid';
    return 'belt';
  }

  function prettifyId(id) {
    return String(id || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function lookupLabel(key, t, order) {
    if (!key) return '';
    const k = String(key);
    const tr = t || {};
    for (const dictName of order) {
      const dict = tr[dictName];
      if (dict && Object.prototype.hasOwnProperty.call(dict, k) && dict[k]) {
        return dict[k];
      }
    }
    return '';
  }

  function getItemName(item, t) {
    const hit = lookupLabel(item, t, ['items', 'recipes']);
    if (hit) return hit;
    return /^[a-z0-9_]+$/.test(String(item || '')) ? prettifyId(item) : String(item || '');
  }

  function getBuildingName(building, t, lang) {
    if (building === 'resource_well') {
      return lang === 'en' ? 'Resource Well' : 'Ressourcenbrunnen';
    }
    const hit = lookupLabel(building, t, ['buildings']);
    if (hit) return hit;
    return /^[a-z0-9_]+$/.test(String(building || '')) ? prettifyId(building) : String(building || '');
  }

  function resolveNodeTitle(node, t) {
    const raw = node && (node.title || node.recipeId || node.id);
    if (!raw) return '';
    const hit = lookupLabel(raw, t, ['recipes', 'items', 'buildings', 'flowStages']);
    if (hit) return hit;
    if (node && node.recipeId && node.recipeId !== raw) {
      const rHit = lookupLabel(node.recipeId, t, ['recipes', 'items', 'buildings']);
      if (rHit) return rHit;
    }
    return /^[a-z0-9_]+$/.test(String(raw)) ? prettifyId(raw) : String(raw);
  }

  function resolveNodeSubtitle(node, t, lang) {
    const raw = node && node.subtitle;
    if (!raw) return '';
    if (raw === 'target') return lang === 'en' ? 'Target Output' : 'Ziel-Output';
    if (raw === 'resource_well') return lang === 'en' ? 'Resource Well Pressurizer' : 'Ressourcenbrunnen';
    const hit = lookupLabel(raw, t, ['buildings', 'recipes', 'items', 'flowStages']);
    if (hit) return hit;
    return /^[a-z0-9_]+$/.test(String(raw)) ? prettifyId(raw) : String(raw);
  }

  function getBuildingIconSvg(building) {
    const inner = BUILDING_ICONS[String(building || '').toLowerCase()] || BUILDING_ICONS.default;
    return `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" style="flex-shrink:0;opacity:0.8" aria-hidden="true">${inner}</svg>`;
  }

  function estimateNodeHeight(node) {
    let h = 96;
    if (node.subtitle) h += 16;
    const inCount = Math.min(6, (node.inputs || []).length);
    const outCount = Math.min(6, (node.outputs || []).length);
    if (inCount > 0 || outCount > 0) h += Math.ceil((inCount + outCount) / 2) * 19 + 10;
    return h;
  }

  function getStageRank(stage, fallbackDepth) {
    if (typeof stage === 'number' && Number.isFinite(stage)) return stage * 10;
    const norm = String(stage || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (Object.prototype.hasOwnProperty.call(STAGE_ORDER, norm)) return STAGE_ORDER[norm];
    const m = norm.match(/^tier_?(\d+)$/);
    if (m) return Number(m[1]) * 10;
    return fallbackDepth * 10 + 25;
  }

  function computeTopoDepths(nodes, edges) {
    const idSet = new Set(nodes.map((n) => n.id));
    const depth = new Map();
    const preds = new Map();
    for (const n of nodes) {
      depth.set(n.id, 0);
      preds.set(n.id, []);
    }
    for (const e of edges) {
      if (idSet.has(e.from) && idSet.has(e.to) && e.from !== e.to && !e.isRecycled) {
        preds.get(e.to).push(e.from);
      }
    }
    const maxIters = Math.min(nodes.length + 2, 20);
    for (let iter = 0; iter < maxIters; iter++) {
      let changed = false;
      for (const n of nodes) {
        const ps = preds.get(n.id);
        let best = depth.get(n.id);
        for (let i = 0; i < ps.length; i++) {
          const cand = depth.get(ps[i]) + 1;
          if (cand > best && cand < maxIters) best = cand;
        }
        if (best !== depth.get(n.id)) {
          depth.set(n.id, best);
          changed = true;
        }
      }
      if (!changed) break;
    }
    return depth;
  }

  function computeAutoLayout(nodes, edges, heightMap, existingPositions) {
    const result = {};
    if (!nodes.length) return result;

    const idSet = new Set(nodes.map((n) => n.id));
    const depths = computeTopoDepths(nodes, edges);

    const colMap = new Map();
    for (const n of nodes) {
      const rank = getStageRank(n.stage, depths.get(n.id) || 0);
      if (!colMap.has(rank)) colMap.set(rank, []);
      colMap.get(rank).push(n);
    }

    const sortedRanks = Array.from(colMap.keys()).sort((a, b) => a - b);
    const nodeColIndex = new Map();
    const columns = sortedRanks.map((rank, colIdx) => {
      const colNodes = colMap.get(rank);
      colNodes.forEach((n) => nodeColIndex.set(n.id, colIdx));
      return colNodes;
    });

    const incoming = new Map();
    const outgoing = new Map();
    for (const n of nodes) {
      incoming.set(n.id, []);
      outgoing.set(n.id, []);
    }
    for (const e of edges) {
      if (!idSet.has(e.from) || !idSet.has(e.to) || e.from === e.to) continue;
      outgoing.get(e.from).push(e.to);
      incoming.get(e.to).push(e.from);
    }

    const kindWeight = { source: 0, machine: 1, generator: 2, target: 3, sink: 4 };
    for (const col of columns) {
      col.sort((a, b) => {
        const kw = (kindWeight[a.kind] || 1) - (kindWeight[b.kind] || 1);
        return kw !== 0 ? kw : String(a.title || a.id).localeCompare(String(b.title || b.id));
      });
    }

    const indexInCol = () => {
      const m = new Map();
      columns.forEach((col) => col.forEach((n, idx) => m.set(n.id, idx)));
      return m;
    };

    // 2 barycenter passes to minimize edge crossings
    for (let pass = 0; pass < 2; pass++) {
      let idxMap = indexInCol();
      for (let c = 1; c < columns.length; c++) {
        const col = columns[c];
        const scores = new Map();
        for (const n of col) {
          const ups = incoming.get(n.id).filter((id) => nodeColIndex.get(id) < c);
          scores.set(n.id, ups.length
            ? ups.reduce((s, id) => s + (idxMap.get(id) || 0), 0) / ups.length
            : (idxMap.get(n.id) || 0));
        }
        col.sort((a, b) => scores.get(a.id) - scores.get(b.id));
      }
      idxMap = indexInCol();
      for (let c = columns.length - 2; c >= 0; c--) {
        const col = columns[c];
        const scores = new Map();
        for (const n of col) {
          const downs = outgoing.get(n.id).filter((id) => nodeColIndex.get(id) > c);
          scores.set(n.id, downs.length
            ? downs.reduce((s, id) => s + (idxMap.get(id) || 0), 0) / downs.length
            : (idxMap.get(n.id) || 0));
        }
        col.sort((a, b) => scores.get(a.id) - scores.get(b.id));
      }
    }

    const colHeights = columns.map((col) =>
      col.reduce((sum, n, idx) => sum + (heightMap.get(n.id) || estimateNodeHeight(n)) + (idx > 0 ? ROW_GAP : 0), 0)
    );
    const maxColHeight = Math.max(200, ...colHeights);

    columns.forEach((col, colIdx) => {
      const x = Math.round(WORLD_PADDING + colIdx * (NODE_WIDTH + COL_GAP));
      let y = Math.round(WORLD_PADDING + (maxColHeight - colHeights[colIdx]) / 2);
      for (const n of col) {
        result[n.id] = { x, y };
        y += Math.round((heightMap.get(n.id) || estimateNodeHeight(n)) + ROW_GAP);
      }
    });

    if (existingPositions && typeof existingPositions === 'object') {
      for (const n of nodes) {
        const saved = existingPositions[n.id];
        if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
          result[n.id] = { x: Math.round(saved.x), y: Math.round(saved.y) };
        }
      }
    }

    return result;
  }

  function injectCoreFallbackStyles() {
    if (document.getElementById('gc-core-style')) return;
    const style = document.createElement('style');
    style.id = 'gc-core-style';
    // Zero-specificity :where() defaults so styles/main.css always wins cleanly
    style.textContent = `
      :where(.gc-root) { position: relative; width: 100%; max-width: 100%; min-width: 0; height: 600px; display: flex; flex-direction: column; border: 1px solid #273244; border-radius: 10px; background: #080c12; overflow: hidden; box-sizing: border-box; }
      :where(.gc-root.is-fullscreen) { position: fixed; inset: 0; z-index: 300; width: 100vw; height: 100vh; border-radius: 0; border: none; }
      :where(.gc-toolbar) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px; background: #101620; border-bottom: 1px solid #273244; }
      :where(.gc-toolbar-group) { display: inline-flex; align-items: center; gap: 4px; }
      :where(.gc-tb-btn) { display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 5px; border: 1px solid #2b384b; background: #1a222e; color: #cbd5e1; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
      :where(.gc-tb-btn.is-active) { background: rgba(250,149,73,0.18); border-color: #fa9549; color: #fa9549; }
      :where(.gc-viewport) { position: relative; flex: 1; width: 100%; overflow: hidden; cursor: grab; touch-action: none; user-select: none; }
      :where(.gc-world) { position: absolute; top: 0; left: 0; transform-origin: 0 0; }
      :where(.gc-edges) { position: absolute; top: 0; left: 0; overflow: visible; pointer-events: none; z-index: 1; }
      :where(.gc-nodes) { position: absolute; top: 0; left: 0; z-index: 3; }
      :where(.gc-node) { position: absolute; width: 248px; box-sizing: border-box; background: #141c26; border: 1px solid #304056; border-radius: 9px; color: #eef2f6; cursor: grab; overflow: hidden; }
      :where(.gc-node.is-dimmed) { opacity: 0.28; }
      :where(.gc-node-body) { padding: 8px 10px; display: flex; flex-direction: column; gap: 5px; }
      :where(.gc-node-head) { display: flex; align-items: center; gap: 6px; }
      :where(.gc-node-building) { flex: 1; min-width: 0; display: inline-flex; align-items: center; gap: 4px; overflow: hidden; }
      :where(.gc-node-building span) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      :where(.gc-edge-group.is-dimmed) { opacity: 0.14; }
      :where(.gc-edge-group.is-highlighted .gc-edge) { stroke-width: 3.4; }
      :where(.gc-edge-flow) { fill: none; stroke-dasharray: 5 11; stroke-linecap: round; opacity: 0; pointer-events: none; }
      :where(.gc-viewport.is-animating .gc-edge-flow) { opacity: 0.9; animation: gc-flow-dash 1.2s linear infinite; }
      @keyframes gc-flow-dash { from { stroke-dashoffset: 32; } to { stroke-dashoffset: 0; } }
      :where(.gc-svg-pill.is-dimmed) { opacity: 0.14; }
      :where(.gc-svg-pill.is-highlighted rect) { stroke-width: 1.8; }
      :where(.gc-popover-inline) { display: flex; align-items: center; gap: 8px; }
      :where(.gc-popover-inline input[type="range"]) { flex: 1; }
      :where(.gc-popover-inline input[type="number"]) { width: 64px; background: #0c1118; color: #eef2f6; border: 1px solid #304056; border-radius: 5px; padding: 3px 6px; font-family: ui-monospace, monospace; font-size: 11px; }
      :where(.gc-popover-close) { border: none; background: transparent; color: #94a3b8; cursor: pointer; font-size: 14px; padding: 2px 4px; }
      :where(.gc-popover-presets, .gc-popover-sloops) { display: flex; gap: 4px; flex-wrap: wrap; }
      :where(.gc-popover-preset, .gc-popover-sloop-btn) { flex: 1; border: 1px solid #2b384b; background: #0e141d; color: #cbd5e1; border-radius: 4px; padding: 4px 6px; font-size: 11px; font-weight: 600; cursor: pointer; }
      :where(.gc-popover-preset.is-active) { background: rgba(250,149,73,0.2); border-color: #fa9549; color: #fa9549; }
      :where(.gc-popover-sloop-btn.is-active) { background: rgba(192,132,252,0.25); border-color: #c084fc; color: #e9d5ff; }
      :where(.gc-popover-hint) { font-size: 10.5px; color: #8ea0b8; line-height: 1.3; }
      :where(.gc-minimap) { position: absolute; right: 12px; bottom: 12px; width: 176px; height: 112px; z-index: 22; }
      :where(.gc-empty) { display: grid; place-items: center; height: 240px; color: #7e92ac; font-size: 13px; border: 1px dashed #2b384b; border-radius: 10px; }
    `;
    document.head.appendChild(style);
  }

  function renderIoChips(list, dir, lang, t) {
    if (!Array.isArray(list) || !list.length) return '';
    const maxShow = 6;
    const shown = list.slice(0, maxShow);
    const extra = list.length - shown.length;
    const gd = root.SatisPlaner && root.SatisPlaner.gameData;
    const chips = shown.map((entry) => {
      const isFluid = Boolean(gd && gd.FLUIDS && gd.FLUIDS.has(entry.item));
      const unit = isFluid ? ' m³' : '';
      const name = getItemName(entry.item, t);
      const cls = `gc-chip ${dir === 'out' ? 'out' : 'in'}`;
      const prefix = dir === 'out' ? '→ ' : '';
      return `<span class="${cls}" title="${esc(name)}: ${esc(fmtNum(entry.rate, lang))}${unit}/min">${prefix}${esc(fmtNum(entry.rate, lang))}${unit} ${esc(name)}</span>`;
    });
    if (extra > 0) {
      const tip = list.slice(maxShow).map((e) => `${getItemName(e.item, t)}: ${fmtNum(e.rate, lang)}`).join('\n');
      chips.push(`<span class="gc-chip" title="${esc(tip)}">+${extra}</span>`);
    }
    return chips.join('');
  }

  function buildEdgePath(x1, y1, x2, y2, isBackEdge) {
    if (isBackEdge) {
      const dx = Math.max(85, Math.min(180, Math.abs(x1 - x2) * 0.4 + 60));
      const loopDrop = Math.max(95, Math.min(190, Math.abs(y2 - y1) * 0.35 + 115));
      const cy = Math.max(y1, y2) + loopDrop;
      const d = `M ${x1} ${y1} C ${x1 + dx} ${y1 + 24}, ${x1 + dx * 0.6} ${cy}, ${(x1 + x2) / 2} ${cy} S ${x2 - dx} ${y2 + 24}, ${x2} ${y2}`;
      return { d, midX: (x1 + x2) / 2, midY: cy - 10 };
    }
    const span = Math.max(54, Math.min(200, (x2 - x1) * 0.5));
    const c1x = x1 + span;
    const c2x = x2 - span;
    const d = `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
    return {
      d,
      midX: 0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2,
      midY: 0.5 * y1 + 0.5 * y2
    };
  }

  function computeSubgraphSets(selectedId, edges) {
    const connectedNodes = new Set([selectedId]);
    const connectedEdges = new Set();

    const walk = (start, dirKey, nextKey) => {
      const q = [start];
      const seen = new Set([start]);
      while (q.length) {
        const cur = q.shift();
        for (const e of edges) {
          if (e[dirKey] === cur) {
            connectedEdges.add(e.id);
            if (!seen.has(e[nextKey])) {
              seen.add(e[nextKey]);
              connectedNodes.add(e[nextKey]);
              q.push(e[nextKey]);
            }
          }
        }
      }
    };
    walk(selectedId, 'from', 'to');
    walk(selectedId, 'to', 'from');
    return { connectedNodes, connectedEdges };
  }

  function getOrCreateViewState(graphId) {
    if (!viewStateByGraphId.has(graphId)) {
      viewStateByGraphId.set(graphId, {
        panX: 0, panY: 0, zoom: 1,
        snap: true, animate: true,
        selectedNodeId: null, popoverNodeId: null,
        initialized: false, lastNodeSig: ''
      });
    }
    return viewStateByGraphId.get(graphId);
  }

  function mount(containerEl, graphModel, opts) {
    if (!containerEl) return null;

    if (typeof containerEl.__gcCleanup === 'function') {
      containerEl.__gcCleanup();
      containerEl.__gcCleanup = null;
    }

    injectCoreFallbackStyles();

    const options = opts || {};
    const lang = options.lang || 'de';
    const t = options.t || (root.SatisPlaner && root.SatisPlaner.i18n && root.SatisPlaner.i18n[lang]) || {};
    const labels = getLabels(lang, t);
    const logistics = options.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' };
    const checklist = options.checklist || {};
    const overrides = options.overrides || {};
    const savedPositions = options.positions || {};

    const nodes = Array.isArray(graphModel && graphModel.nodes) ? graphModel.nodes : [];
    const rawEdges = Array.isArray(graphModel && graphModel.edges) ? graphModel.edges : [];
    const graphId = (graphModel && graphModel.graphId) || 'default_graph';

    if (!nodes.length) {
      containerEl.innerHTML = `<div class="gc-empty">${esc(labels.empty)}</div>`;
      return null;
    }

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const edges = rawEdges
      .filter((e) => nodeMap.has(e.from) && nodeMap.has(e.to))
      .map((e, i) => ({ ...e, id: e.id || `${e.from}__${e.to}__${e.item || i}__${i}` }));

    const vs = getOrCreateViewState(graphId);
    if (vs.selectedNodeId && !nodeMap.has(vs.selectedNodeId)) vs.selectedNodeId = null;
    if (vs.popoverNodeId && !nodeMap.has(vs.popoverNodeId)) vs.popoverNodeId = null;

    const uid = `gc_${String(graphId).replace(/[^a-zA-Z0-9_-]/g, '_')}_${Math.floor(Math.random() * 1e6)}`;

    containerEl.innerHTML = `
      <div class="gc-root" data-graph-id="${esc(graphId)}">
        <div class="gc-toolbar">
          <div class="gc-toolbar-group">
            <button type="button" class="gc-tb-btn" data-gc="auto-layout" title="${esc(labels.autoLayout)}">↻ ${esc(labels.autoLayout)}</button>
            <button type="button" class="gc-tb-btn" data-gc="fit" title="${esc(labels.fit)}">⊡ ${esc(labels.fit)}</button>
          </div>
          <div class="gc-toolbar-group">
            <button type="button" class="gc-tb-btn" data-gc="zoom-out" title="${esc(labels.zoomOut)}">−</button>
            <button type="button" class="gc-tb-btn gc-zoom-label gc-zoom-readout" data-gc="zoom-reset" title="${esc(labels.zoomReset)}">100%</button>
            <button type="button" class="gc-tb-btn" data-gc="zoom-in" title="${esc(labels.zoomIn)}">+</button>
          </div>
          <div class="gc-toolbar-group">
            <button type="button" class="gc-tb-btn ${vs.snap ? 'is-active' : ''}" data-gc="toggle-snap" title="${esc(labels.snap)} (${GRID_SIZE}px)">⊞ ${esc(labels.snap)}</button>
            <button type="button" class="gc-tb-btn ${vs.animate ? 'is-active' : ''}" data-gc="toggle-anim" title="${esc(labels.animate)}">▸ ${esc(labels.animate)}</button>
          </div>
          <div class="gc-toolbar-group">
            <button type="button" class="gc-tb-btn" data-gc="export-svg" title="${esc(labels.exportSvg)}">↓ ${esc(labels.exportSvg)}</button>
            <button type="button" class="gc-tb-btn" data-gc="fullscreen" title="${esc(labels.fullscreen)}">⛶</button>
          </div>
        </div>
        <div class="gc-viewport ${vs.animate ? 'is-animating' : ''}">
          <div class="gc-world">
            <svg class="gc-edges" xmlns="http://www.w3.org/2000/svg" width="1" height="1">
              <defs>
                ${Object.entries(EDGE_COLORS).map(([type, color]) => `
                  <marker id="${uid}_arrow_${type}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${color}"/>
                  </marker>
                `).join('')}
              </defs>
              <g class="gc-edges-layer"></g>
              <g class="gc-ports-layer"></g>
              <g class="gc-pills-layer"></g>
            </svg>
            <div class="gc-nodes"></div>
          </div>
          <div class="gc-legend">
            <span class="gc-legend-item"><i class="gc-legend-dot" style="background:${EDGE_COLORS.belt}"></i>${esc(labels.legendBelt)}</span>
            <span class="gc-legend-item"><i class="gc-legend-dot" style="background:${EDGE_COLORS.fluid}"></i>${esc(labels.legendFluid)}</span>
            <span class="gc-legend-item"><i class="gc-legend-dot" style="background:${EDGE_COLORS.recycled}"></i>${esc(labels.legendRecycled)}</span>
            <span class="gc-legend-item"><i class="gc-legend-dot" style="background:${EDGE_COLORS.radioactive}"></i>${esc(labels.legendRadioactive)}</span>
          </div>
          <div class="gc-minimap" title="${esc(labels.minimapHint)}">
            <svg xmlns="http://www.w3.org/2000/svg"></svg>
          </div>
          <div class="gc-popover-host"></div>
        </div>
      </div>
    `;

    const rootEl = containerEl.querySelector('.gc-root');
    const viewportEl = rootEl.querySelector('.gc-viewport');
    const worldEl = rootEl.querySelector('.gc-world');
    const edgesLayer = rootEl.querySelector('.gc-edges-layer');
    const portsLayer = rootEl.querySelector('.gc-ports-layer');
    const pillsLayer = rootEl.querySelector('.gc-pills-layer');
    const nodesLayer = rootEl.querySelector('.gc-nodes');
    const zoomReadout = rootEl.querySelector('[data-gc="zoom-reset"]');
    const snapBtn = rootEl.querySelector('[data-gc="toggle-snap"]');
    const animBtn = rootEl.querySelector('[data-gc="toggle-anim"]');
    const fsBtn = rootEl.querySelector('[data-gc="fullscreen"]');
    const minimapEl = rootEl.querySelector('.gc-minimap');
    const minimapSvg = minimapEl.querySelector('svg');
    const popoverHost = rootEl.querySelector('.gc-popover-host');

    const nodeEls = new Map();
    const heightMap = new Map();
    const edgeDomMap = new Map();
    const edgesByNode = new Map();
    for (const n of nodes) edgesByNode.set(n.id, []);
    for (const e of edges) {
      edgesByNode.get(e.from).push(e);
      if (e.to !== e.from) edgesByNode.get(e.to).push(e);
    }

    const nodeFrag = document.createDocumentFragment();
    for (const node of nodes) {
      const el = document.createElement('div');
      const kind = node.kind || 'machine';
      const isChecked = Boolean(checklist[node.id]);
      const ov = overrides[node.id];
      const hasOverride = Boolean(ov && (ov.clock != null || ov.somersloops != null));
      const canEdit = node.overridable !== false;

      el.className = [
        'gc-node',
        `kind-${kind}`,
        isChecked ? 'is-checked' : '',
        hasOverride ? 'has-override' : '',
        node.isRecycled ? 'is-recycled' : ''
      ].filter(Boolean).join(' ');
      el.dataset.nodeId = node.id;

      const countNum = Number.isFinite(node.totalCount) ? node.totalCount : Math.ceil(node.exactCount || 1);
      const countLabel = countNum > 0 ? `${countNum}×` : `${fmtNum(node.exactCount || 0, lang, 2)}×`;

      const isGen = Boolean(node.isGenerator || kind === 'generator');
      const powerVal = Number(node.powerMW) || 0;
      const peakVal = Number(node.peakPowerMW) || powerVal;
      const powerText = `${isGen ? '+' : (powerVal > 0 ? '-' : '')}${fmtMW(Math.abs(powerVal), lang)}`;
      const powerTitle = peakVal > powerVal + 0.5 ? `${labels.peak}: ${fmtMW(peakVal, lang)}` : '';

      const shards = Number(node.shards) || 0;
      const sloops = Number(node.somersloops) || 0;
      const maxSloops = Number(node.maxSomersloops) || 0;

      const badges = [];
      if (node.clockSummary) {
        badges.push(`<span class="gc-badge">${esc(node.clockSummary)}</span>`);
      } else if (Number.isFinite(node.clockPercent)) {
        badges.push(`<span class="gc-badge">${esc(fmtNum(node.clockPercent, lang, 1))}%</span>`);
      }
      if (Math.abs(powerVal) > 0.01) {
        badges.push(`<span class="gc-badge ${isGen ? 'power-pos' : 'power-neg'}" ${powerTitle ? `title="${esc(powerTitle)}"` : ''}>${esc(powerText)}</span>`);
      }
      if (shards > 0) badges.push(`<span class="gc-badge shards" title="Power Shards">⚡ ${shards}</span>`);
      if (sloops > 0) badges.push(`<span class="gc-badge loop" title="Somersloops">◉ ${sloops}${maxSloops > 0 ? `/${maxSloops}` : ''}</span>`);
      if (hasOverride) badges.push(`<span class="gc-badge override">✎ ${esc(labels.override)}</span>`);
      if (isChecked) badges.push(`<span class="gc-badge checked">✓ ${esc(labels.builtDone)}</span>`);

      const inChips = renderIoChips(node.inputs, 'in', lang, t);
      const outChips = renderIoChips(node.outputs, 'out', lang, t);
      const ioHtml = (inChips || outChips) ? `<div class="gc-node-chips">${inChips}${outChips}</div>` : '';

      const nodeTitle = resolveNodeTitle(node, t);
      const nodeSubtitle = resolveNodeSubtitle(node, t, lang);
      const bldgLabel = getBuildingName(node.building, t, lang);
      const showSubtitle = Boolean(nodeSubtitle && nodeSubtitle !== nodeTitle && nodeSubtitle !== bldgLabel);

      el.innerHTML = `
        <div class="gc-node-body">
          <div class="gc-node-head">
            <span class="gc-node-count">${esc(countLabel)}</span>
            <span class="gc-node-building" title="${esc(bldgLabel)}">${getBuildingIconSvg(node.building)}<span>${esc(bldgLabel)}</span></span>
            <span class="gc-node-actions">
              ${canEdit ? `<button type="button" class="gc-node-btn" data-gc-edit="${esc(node.id)}" title="${esc(labels.editNode)}" aria-label="${esc(labels.editNode)}">⚙</button>` : ''}
              <button type="button" class="gc-node-btn ${isChecked ? 'is-checked' : ''}" data-gc-check="${esc(node.id)}" title="${esc(isChecked ? labels.builtDone : labels.markBuilt)}" aria-label="${esc(labels.markBuilt)}">${isChecked ? '✓' : '○'}</button>
            </span>
          </div>
          <div class="gc-node-title">${esc(nodeTitle)}</div>
          ${showSubtitle ? `<div class="gc-node-sub">${esc(nodeSubtitle)}</div>` : ''}
          ${badges.length ? `<div class="gc-node-badges">${badges.join('')}</div>` : ''}
          ${ioHtml}
        </div>
      `;

      nodeEls.set(node.id, el);
      nodeFrag.appendChild(el);
    }
    nodesLayer.appendChild(nodeFrag);

    // Measure actual heights after DOM insertion for zero-overlap layout
    for (const node of nodes) {
      const el = nodeEls.get(node.id);
      const h = el ? el.offsetHeight : 0;
      heightMap.set(node.id, h > 40 ? h : estimateNodeHeight(node));
    }

    let positions = computeAutoLayout(nodes, edges, heightMap, savedPositions);

    function applyNodePosition(nodeId) {
      const el = nodeEls.get(nodeId);
      const p = positions[nodeId];
      if (!el || !p) return;
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    }
    nodes.forEach((n) => applyNodePosition(n.id));

    const outPortOrder = new Map();
    const inPortOrder = new Map();
    nodes.forEach((n) => {
      outPortOrder.set(n.id, []);
      inPortOrder.set(n.id, []);
    });
    edges.forEach((e) => {
      outPortOrder.get(e.from).push(e.id);
      inPortOrder.get(e.to).push(e.id);
    });

    const edgePortOffsets = new Map();
    function recomputePortOffsets() {
      const sortSide = (list, otherKey) => {
        list.sort((idA, idB) => {
          const eA = edges.find((x) => x.id === idA);
          const eB = edges.find((x) => x.id === idB);
          const pA = eA ? positions[eA[otherKey]] : null;
          const pB = eB ? positions[eB[otherKey]] : null;
          return ((pA && pA.y) || 0) - ((pB && pB.y) || 0);
        });
      };
      for (const n of nodes) {
        const outs = outPortOrder.get(n.id);
        const ins = inPortOrder.get(n.id);
        sortSide(outs, 'to');
        sortSide(ins, 'from');
        const h = heightMap.get(n.id) || 110;
        const spread = Math.min(44, Math.max(12, h * 0.4));
        outs.forEach((eid, idx) => {
          const cur = edgePortOffsets.get(eid) || { outY: 0, inY: 0 };
          cur.outY = outs.length > 1 ? ((idx / (outs.length - 1)) - 0.5) * spread : 0;
          edgePortOffsets.set(eid, cur);
        });
        ins.forEach((eid, idx) => {
          const cur = edgePortOffsets.get(eid) || { outY: 0, inY: 0 };
          cur.inY = ins.length > 1 ? ((idx / (ins.length - 1)) - 0.5) * spread : 0;
          edgePortOffsets.set(eid, cur);
        });
      }
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs) {
      const el = document.createElementNS(SVG_NS, tag);
      if (attrs) {
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      }
      return el;
    }

    function createEdgesDom() {
      edgesLayer.innerHTML = '';
      portsLayer.innerHTML = '';
      pillsLayer.innerHTML = '';
      edgeDomMap.clear();

      for (const edge of edges) {
        const type = getEdgeType(edge);
        const color = EDGE_COLORS[type];
        const bp = resolveBeltPipe(edge, logistics);
        const unit = bp.isFluid ? ' m³' : '';
        const itemLabel = getItemName(edge.item, t);
        const pillText = `${fmtNum(edge.rate, lang)}${unit}/m • ${bp.count}×${bp.isFluid ? 'P' : 'B'}`;
        const pillWidth = Math.max(76, pillText.length * 6.0 + 14);

        const group = svgEl('g', {
          class: `gc-edge-group is-${type}`,
          'data-edge-id': edge.id,
          style: `color:${color}`
        });
        const path = svgEl('path', {
          class: `gc-edge gc-edge-${type}`,
          stroke: color,
          'stroke-width': type === 'radioactive' ? '2.6' : '2.2',
          'marker-end': `url(#${uid}_arrow_${type})`
        });
        const flow = svgEl('path', {
          class: 'gc-edge-flow',
          stroke: '#ffffff',
          'stroke-width': '1.8'
        });
        const title = svgEl('title');
        title.textContent = `${itemLabel}: ${fmtNum(edge.rate, lang)}${unit}/min (${bp.label})`;
        group.appendChild(path);
        group.appendChild(flow);
        group.appendChild(title);
        edgesLayer.appendChild(group);

        const portDot = svgEl('circle', { r: '3.2', fill: '#0b1017', stroke: color, 'stroke-width': '1.6' });
        portsLayer.appendChild(portDot);

        const pillGroup = svgEl('g', { class: `gc-svg-pill is-${type}`, 'data-edge-id': edge.id });
        const pillRect = svgEl('rect', {
          x: -pillWidth / 2, y: -9.5, width: pillWidth, height: 19, rx: 9.5,
          fill: '#0b1018', stroke: color, 'stroke-width': '1', 'stroke-opacity': '0.7'
        });
        const pillTxt = svgEl('text', {
          x: 0, y: 3.3, 'text-anchor': 'middle', fill: '#e5edf6',
          'font-size': '9.5', 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-weight': '600'
        });
        pillTxt.textContent = pillText;
        const pillTitle = svgEl('title');
        pillTitle.textContent = title.textContent;
        pillGroup.appendChild(pillRect);
        pillGroup.appendChild(pillTxt);
        pillGroup.appendChild(pillTitle);
        pillsLayer.appendChild(pillGroup);

        edgeDomMap.set(edge.id, { group, path, flow, portDot, pillGroup, color, type, pillWidth, pillText });
      }
    }

    function updateSingleEdgeGeometry(edge) {
      const entry = edgeDomMap.get(edge.id);
      const fromPos = positions[edge.from];
      const toPos = positions[edge.to];
      if (!entry || !fromPos || !toPos) return;

      const fromH = heightMap.get(edge.from) || 110;
      const toH = heightMap.get(edge.to) || 110;
      const offsets = edgePortOffsets.get(edge.id) || { outY: 0, inY: 0 };

      const x1 = fromPos.x + NODE_WIDTH;
      const y1 = fromPos.y + fromH / 2 + offsets.outY;
      const x2 = toPos.x;
      const y2 = toPos.y + toH / 2 + offsets.inY;
      const isBackEdge = toPos.x < fromPos.x + NODE_WIDTH * 0.65 || edge.from === edge.to;

      const { d, midX, midY } = buildEdgePath(x1, y1, x2, y2, isBackEdge);
      entry.path.setAttribute('d', d);
      entry.flow.setAttribute('d', d);
      entry.portDot.setAttribute('cx', x1.toFixed(1));
      entry.portDot.setAttribute('cy', y1.toFixed(1));
      entry.pillGroup.setAttribute('transform', `translate(${midX.toFixed(1)}, ${midY.toFixed(1)})`);
      entry.geom = { x1, y1, x2, y2, d, midX, midY };
    }

    function updateEdgesForNode(nodeId) {
      (edgesByNode.get(nodeId) || []).forEach(updateSingleEdgeGeometry);
    }

    function updateAllEdges() {
      recomputePortOffsets();
      edges.forEach(updateSingleEdgeGeometry);
    }

    function getWorldBounds() {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const n of nodes) {
        const p = positions[n.id];
        if (!p) continue;
        const h = heightMap.get(n.id) || 110;
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x + NODE_WIDTH > maxX) maxX = p.x + NODE_WIDTH;
        if (p.y + h > maxY) maxY = p.y + h;
      }
      if (!Number.isFinite(minX)) return { minX: 0, minY: 0, width: 600, height: 400, maxX: 600, maxY: 400 };
      const pad = 48;
      return {
        minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad,
        width: Math.max(100, (maxX - minX) + pad * 2),
        height: Math.max(100, (maxY - minY) + pad * 2)
      };
    }

    let minimapTransform = null;
    function renderMinimap() {
      const mw = minimapEl.clientWidth || 176;
      const mh = minimapEl.clientHeight || 112;
      const b = getWorldBounds();
      const vw = viewportEl.clientWidth || 800;
      const vh = viewportEl.clientHeight || 600;

      const viewX0 = -vs.panX / vs.zoom;
      const viewY0 = -vs.panY / vs.zoom;
      const viewW = vw / vs.zoom;
      const viewH = vh / vs.zoom;

      const fullMinX = Math.min(b.minX, viewX0);
      const fullMinY = Math.min(b.minY, viewY0);
      const fullMaxX = Math.max(b.maxX, viewX0 + viewW);
      const fullMaxY = Math.max(b.maxY, viewY0 + viewH);
      const fw = Math.max(1, fullMaxX - fullMinX);
      const fh = Math.max(1, fullMaxY - fullMinY);
      const scale = Math.min((mw - 8) / fw, (mh - 8) / fh);
      const ox = (mw - fw * scale) / 2 - fullMinX * scale;
      const oy = (mh - fh * scale) / 2 - fullMinY * scale;
      minimapTransform = { scale, ox, oy };

      const hl = vs.selectedNodeId ? computeSubgraphSets(vs.selectedNodeId, edges) : null;
      const parts = [];

      for (const e of edges) {
        const pf = positions[e.from];
        const pt = positions[e.to];
        if (!pf || !pt) continue;
        const x1 = (pf.x + NODE_WIDTH) * scale + ox;
        const y1 = (pf.y + (heightMap.get(e.from) || 110) / 2) * scale + oy;
        const x2 = pt.x * scale + ox;
        const y2 = (pt.y + (heightMap.get(e.to) || 110) / 2) * scale + oy;
        const opacity = hl ? (hl.connectedEdges.has(e.id) ? 0.9 : 0.12) : 0.35;
        parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${EDGE_COLORS[getEdgeType(e)]}" stroke-width="1" stroke-opacity="${opacity}"/>`);
      }
      for (const n of nodes) {
        const p = positions[n.id];
        if (!p) continue;
        const h = heightMap.get(n.id) || 110;
        const fill = KIND_COLORS[n.kind] || KIND_COLORS.machine;
        const opacity = checklist[n.id] ? 0.42 : (hl ? (hl.connectedNodes.has(n.id) ? 0.95 : 0.25) : 0.85);
        parts.push(`<rect x="${(p.x * scale + ox).toFixed(1)}" y="${(p.y * scale + oy).toFixed(1)}" width="${Math.max(3, NODE_WIDTH * scale).toFixed(1)}" height="${Math.max(2.5, h * scale).toFixed(1)}" rx="1.5" fill="${fill}" fill-opacity="${opacity}"/>`);
      }
      parts.push(`<rect class="gc-minimap-viewport" x="${(viewX0 * scale + ox).toFixed(1)}" y="${(viewY0 * scale + oy).toFixed(1)}" width="${Math.max(4, viewW * scale).toFixed(1)}" height="${Math.max(4, viewH * scale).toFixed(1)}" rx="2"/>`);

      minimapSvg.setAttribute('viewBox', `0 0 ${mw} ${mh}`);
      minimapSvg.innerHTML = parts.join('');
    }

    function applyCamera() {
      worldEl.style.transform = `translate3d(${vs.panX}px, ${vs.panY}px, 0) scale(${vs.zoom})`;
      zoomReadout.textContent = `${Math.round(vs.zoom * 100)}%`;
      const gs = Math.max(10, GRID_SIZE * vs.zoom);
      const gm = gs * 5;
      viewportEl.style.backgroundSize = `${gs}px ${gs}px, ${gm}px ${gm}px, ${gm}px ${gm}px`;
      viewportEl.style.backgroundPosition = `${vs.panX}px ${vs.panY}px`;
      renderMinimap();
      if (vs.popoverNodeId) positionPopover();
    }

    function fitToView() {
      const vw = viewportEl.clientWidth;
      const vh = viewportEl.clientHeight;
      if (vw <= 0 || vh <= 0) return;
      const b = getWorldBounds();
      const zoom = clamp(Math.min(vw / b.width, vh / b.height), MIN_ZOOM, 1.12);
      vs.zoom = zoom;
      vs.panX = (vw - b.width * zoom) / 2 - b.minX * zoom;
      vs.panY = (vh - b.height * zoom) / 2 - b.minY * zoom;
      applyCamera();
    }

    function zoomAt(targetZoom, clientX, clientY) {
      const rect = viewportEl.getBoundingClientRect();
      const cx = clientX != null ? clientX - rect.left : rect.width / 2;
      const cy = clientY != null ? clientY - rect.top : rect.height / 2;
      const nextZoom = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);
      const wx = (cx - vs.panX) / vs.zoom;
      const wy = (cy - vs.panY) / vs.zoom;
      vs.zoom = nextZoom;
      vs.panX = cx - wx * nextZoom;
      vs.panY = cy - wy * nextZoom;
      applyCamera();
    }

    function applyHighlight() {
      const selId = vs.selectedNodeId;
      if (!selId) {
        nodeEls.forEach((el) => el.classList.remove('is-selected', 'is-highlighted', 'is-dimmed'));
        edgeDomMap.forEach(({ group, path, flow, pillGroup }) => {
          group.classList.remove('is-highlighted', 'is-dimmed');
          path.classList.remove('is-highlighted', 'is-dimmed');
          flow.classList.remove('is-highlighted', 'is-dimmed');
          pillGroup.classList.remove('is-highlighted', 'is-dimmed');
        });
        renderMinimap();
        return;
      }

      const { connectedNodes, connectedEdges } = computeSubgraphSets(selId, edges);
      nodeEls.forEach((el, id) => {
        el.classList.toggle('is-selected', id === selId);
        el.classList.toggle('is-highlighted', id !== selId && connectedNodes.has(id));
        el.classList.toggle('is-dimmed', !connectedNodes.has(id));
      });
      edgeDomMap.forEach(({ group, path, flow, pillGroup }, eid) => {
        const hit = connectedEdges.has(eid);
        [group, path, flow, pillGroup].forEach((node) => {
          node.classList.toggle('is-highlighted', hit);
          node.classList.toggle('is-dimmed', !hit);
        });
      });
      renderMinimap();
    }

    function closePopover() {
      vs.popoverNodeId = null;
      popoverHost.innerHTML = '';
    }

    function positionPopover() {
      const pop = popoverHost.querySelector('.gc-popover');
      if (!pop || !vs.popoverNodeId) return;
      const p = positions[vs.popoverNodeId];
      const h = heightMap.get(vs.popoverNodeId) || 110;
      if (!p) return;

      const vw = viewportEl.clientWidth || 800;
      const vh = viewportEl.clientHeight || 600;
      const pw = pop.offsetWidth || 270;
      const ph = pop.offsetHeight || 250;

      const screenRight = (p.x + NODE_WIDTH) * vs.zoom + vs.panX;
      const screenLeft = p.x * vs.zoom + vs.panX;
      const screenTop = p.y * vs.zoom + vs.panY;

      let left = screenRight + 12;
      if (left + pw > vw - 12) left = screenLeft - pw - 12;
      left = clamp(left, 12, Math.max(12, vw - pw - 12));

      let top = screenTop + Math.min(0, (h * vs.zoom - ph) / 2);
      top = clamp(top, 12, Math.max(12, vh - ph - 12));

      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    }

    function openPopover(nodeId) {
      const node = nodeMap.get(nodeId);
      if (!node || node.overridable === false) return;
      vs.popoverNodeId = nodeId;
      vs.selectedNodeId = nodeId;
      applyHighlight();

      const ov = overrides[nodeId] || {};
      const initialClock = clamp(
        Number.isFinite(ov.clock) ? ov.clock : (Number.isFinite(node.clockPercent) ? node.clockPercent : 100),
        1, 250
      );
      const maxSloops = Math.max(0, Number(node.maxSomersloops) || 0);
      const initialSloops = clamp(
        Number.isFinite(ov.somersloops) ? ov.somersloops : (Number(node.somersloops) || 0),
        0, maxSloops
      );
      const isChecked = Boolean(checklist[nodeId]);
      const hasOverride = Boolean(ov.clock != null || ov.somersloops != null);

      const sloopHtml = maxSloops > 0
        ? `<div class="gc-popover-row">
            <label>${esc(labels.somersloops)} (<span data-pop-sloop-val>${initialSloops}</span> / ${maxSloops})</label>
            <div class="gc-popover-sloops">
              ${Array.from({ length: maxSloops + 1 }, (_, i) =>
                `<button type="button" class="gc-popover-sloop-btn ${i === initialSloops ? 'is-active' : ''}" data-pop-sloop="${i}">${i}</button>`
              ).join('')}
            </div>
            <div class="gc-popover-hint" data-pop-sloop-hint></div>
          </div>`
        : `<div class="gc-popover-hint">${esc(labels.hintNoSlots)}</div>`;

      popoverHost.innerHTML = `
        <div class="gc-popover" data-pop-node="${esc(nodeId)}">
          <div class="gc-popover-head">
            <span class="gc-popover-title">${esc(resolveNodeTitle(node, t))}</span>
            <button type="button" class="gc-popover-close" data-pop-close aria-label="${esc(labels.close)}">✕</button>
          </div>
          <div class="gc-popover-hint">${esc(labels.noOverrideHint)}</div>
          <div class="gc-popover-row">
            <label>${esc(labels.clockPct)}</label>
            <div class="gc-popover-inline">
              <input type="range" min="1" max="250" step="1" value="${Math.round(initialClock)}" data-pop-clock-range />
              <input type="number" min="1" max="250" step="0.1" value="${Math.round(initialClock * 10) / 10}" data-pop-clock-num />
            </div>
            <div class="gc-popover-presets">
              ${[100, 150, 200, 250].map((v) =>
                `<button type="button" class="gc-popover-preset ${Math.round(initialClock) === v ? 'is-active' : ''}" data-pop-preset="${v}">${v}%</button>`
              ).join('')}
            </div>
          </div>
          ${sloopHtml}
          <div class="gc-popover-actions">
            <button type="button" class="gc-tb-btn" data-pop-toggle-check>${isChecked ? '✓ ' + esc(labels.builtDone) : '○ ' + esc(labels.markBuilt)}</button>
            ${hasOverride ? `<button type="button" class="gc-tb-btn" data-pop-clear>${esc(labels.clearOverride)}</button>` : ''}
            <button type="button" class="gc-tb-btn is-active" data-pop-apply>${esc(labels.apply)}</button>
          </div>
        </div>
      `;

      const pop = popoverHost.querySelector('.gc-popover');
      const rangeEl = pop.querySelector('[data-pop-clock-range]');
      const numEl = pop.querySelector('[data-pop-clock-num]');
      const sloopValEl = pop.querySelector('[data-pop-sloop-val]');
      const sloopHintEl = pop.querySelector('[data-pop-sloop-hint]');
      let curClock = initialClock;
      let curSloops = initialSloops;

      const refreshSloopHint = () => {
        if (!sloopHintEl || maxSloops <= 0) return;
        const outMult = 1 + curSloops / maxSloops;
        sloopHintEl.textContent = labels.sloopHint
          .replace('{out}', fmtNum(outMult, lang, 2))
          .replace('{pow}', fmtNum(outMult * outMult, lang, 2));
      };
      const refreshClockPresets = () => {
        pop.querySelectorAll('[data-pop-preset]').forEach((b) => {
          b.classList.toggle('is-active', Math.abs(Number(b.dataset.popPreset) - curClock) < 0.05);
        });
      };
      const emitOverride = () => {
        if (typeof options.onOverrideChange !== 'function') return;
        const patch = { clock: clamp(Math.round(curClock * 100) / 100, 1, 250) };
        if (maxSloops > 0) patch.somersloops = curSloops;
        options.onOverrideChange(nodeId, patch);
      };

      refreshSloopHint();
      positionPopover();

      pop.addEventListener('pointerdown', (e) => e.stopPropagation());
      pop.addEventListener('wheel', (e) => e.stopPropagation());

      rangeEl.addEventListener('input', () => {
        curClock = Number(rangeEl.value);
        numEl.value = String(curClock);
        refreshClockPresets();
      });
      numEl.addEventListener('input', () => {
        const v = Number(numEl.value);
        if (Number.isFinite(v)) {
          curClock = clamp(v, 1, 250);
          rangeEl.value = String(Math.round(curClock));
          refreshClockPresets();
        }
      });
      pop.querySelectorAll('[data-pop-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          curClock = Number(btn.dataset.popPreset);
          rangeEl.value = String(curClock);
          numEl.value = String(curClock);
          refreshClockPresets();
          emitOverride();
        });
      });
      pop.querySelectorAll('[data-pop-sloop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          curSloops = Number(btn.dataset.popSloop);
          if (sloopValEl) sloopValEl.textContent = String(curSloops);
          pop.querySelectorAll('[data-pop-sloop]').forEach((b) => {
            b.classList.toggle('is-active', Number(b.dataset.popSloop) === curSloops);
          });
          refreshSloopHint();
          emitOverride();
        });
      });
      pop.querySelector('[data-pop-apply]').addEventListener('click', emitOverride);
      pop.querySelector('[data-pop-close]').addEventListener('click', closePopover);
      const clearBtn = pop.querySelector('[data-pop-clear]');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          if (typeof options.onOverrideChange === 'function') options.onOverrideChange(nodeId, null);
        });
      }
      pop.querySelector('[data-pop-toggle-check]').addEventListener('click', () => {
        if (typeof options.onToggleCheck === 'function') options.onToggleCheck(nodeId);
      });
    }

    function exportSvg() {
      const b = getWorldBounds();
      const pad = 40;
      const vx = b.minX - pad, vy = b.minY - pad;
      const vw = Math.ceil(b.width + pad * 2), vh = Math.ceil(b.height + pad * 2);

      const defs = Object.entries(EDGE_COLORS).map(([type, color]) =>
        `<marker id="exp_arrow_${type}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${color}"/></marker>`
      ).join('');

      const edgeParts = [], pillParts = [];
      edgeDomMap.forEach((entry) => {
        if (!entry.geom) return;
        edgeParts.push(`<path d="${entry.geom.d}" fill="none" stroke="${entry.color}" stroke-width="${entry.type === 'radioactive' ? '2.6' : '2.2'}" stroke-linecap="round" marker-end="url(#exp_arrow_${entry.type})"/>`);
        pillParts.push(`<g transform="translate(${entry.geom.midX.toFixed(1)}, ${entry.geom.midY.toFixed(1)})"><rect x="${(-entry.pillWidth / 2).toFixed(1)}" y="-9.5" width="${entry.pillWidth.toFixed(1)}" height="19" rx="9.5" fill="#0b1018" stroke="${entry.color}" stroke-width="1"/><text x="0" y="3.3" text-anchor="middle" fill="#e5edf6" font-size="9.5" font-family="Consolas, monospace" font-weight="600">${esc(entry.pillText)}</text></g>`);
      });

      const nodeParts = nodes.map((n) => {
        const p = positions[n.id];
        if (!p) return '';
        const h = heightMap.get(n.id) || 110;
        const accent = KIND_COLORS[n.kind] || KIND_COLORS.machine;
        const countNum = Number.isFinite(n.totalCount) ? n.totalCount : Math.ceil(n.exactCount || 1);
        const pw = Number(n.powerMW) || 0;
        const isGen = Boolean(n.isGenerator || n.kind === 'generator');
        const pwTxt = `${isGen ? '+' : (pw > 0 ? '-' : '')}${fmtMW(Math.abs(pw), lang)}`;
        const meta = [n.clockSummary || '', pwTxt, n.somersloops > 0 ? `Sloop ${n.somersloops}` : ''].filter(Boolean).join(' • ');
        const inLine = (n.inputs || []).slice(0, 3).map((i) => `${fmtNum(i.rate, lang)} ${getItemName(i.item, t)}`).join(', ');
        const outLine = (n.outputs || []).slice(0, 3).map((o) => `→ ${fmtNum(o.rate, lang)} ${getItemName(o.item, t)}`).join(', ');
        return `<g transform="translate(${p.x}, ${p.y})"><rect width="${NODE_WIDTH}" height="${h}" rx="9" fill="#141c26" stroke="#304056" stroke-width="1.2"/><rect width="${NODE_WIDTH}" height="4" rx="2" fill="${accent}"/><text x="12" y="24" fill="#fa9549" font-size="12" font-family="Consolas, monospace" font-weight="700">${esc(countNum)}×</text><text x="48" y="23" fill="#8ea0b8" font-size="10" font-family="Segoe UI, sans-serif">${esc(getBuildingName(n.building, t, lang).slice(0, 26))}</text><text x="12" y="43" fill="#f1f5f9" font-size="13" font-family="Segoe UI, sans-serif" font-weight="700">${esc(resolveNodeTitle(n, t).slice(0, 32))}</text><text x="12" y="61" fill="#cbd5e1" font-size="10" font-family="Consolas, monospace">${esc(meta.slice(0, 38))}</text>${inLine ? `<text x="12" y="81" fill="#9fb0c7" font-size="9.5" font-family="Consolas, monospace">${esc(inLine.slice(0, 38))}</text>` : ''}${outLine ? `<text x="12" y="96" fill="#7dd3fc" font-size="9.5" font-family="Consolas, monospace">${esc(outLine.slice(0, 38))}</text>` : ''}</g>`;
      });

      const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="${vx} ${vy} ${vw} ${vh}"><defs>${defs}</defs><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#080c12"/><g>${edgeParts.join('')}</g><g>${nodeParts.join('')}</g><g>${pillParts.join('')}</g></svg>`;
      const url = URL.createObjectURL(new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `satisplaner-${graphId}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    createEdgesDom();
    updateAllEdges();

    const nodeSig = nodes.map((n) => n.id).sort().join('|');
    if (!vs.initialized || vs.lastNodeSig !== nodeSig) {
      vs.initialized = true;
      vs.lastNodeSig = nodeSig;
      fitToView();
    } else {
      applyCamera();
    }
    applyHighlight();
    if (vs.popoverNodeId) openPopover(vs.popoverNodeId);

    // ---- Pointer Events (Mouse + Touch) ----
    let activePan = null;
    let activeNodeDrag = null;
    let activeMinimapDrag = false;

    viewportEl.addEventListener('pointerdown', (e) => {
      const isMiddle = e.button === 1;
      const isPrimary = e.button === 0 || e.pointerType === 'touch';
      if (!isMiddle && (!isPrimary || e.target.closest('.gc-node, .gc-popover, .gc-minimap, button, input, select'))) return;
      e.preventDefault();
      activePan = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, originPanX: vs.panX, originPanY: vs.panY, moved: false };
      viewportEl.classList.add('is-panning');
      try { viewportEl.setPointerCapture(e.pointerId); } catch (_err) {}
    });

    viewportEl.addEventListener('pointermove', (e) => {
      if (!activePan || e.pointerId !== activePan.pointerId) return;
      const dx = e.clientX - activePan.startX;
      const dy = e.clientY - activePan.startY;
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD) activePan.moved = true;
      vs.panX = activePan.originPanX + dx;
      vs.panY = activePan.originPanY + dy;
      applyCamera();
    });

    const endPan = (e) => {
      if (!activePan || e.pointerId !== activePan.pointerId) return;
      const wasMoved = activePan.moved;
      activePan = null;
      viewportEl.classList.remove('is-panning');
      try { viewportEl.releasePointerCapture(e.pointerId); } catch (_err) {}
      if (!wasMoved && e.button === 0) {
        vs.selectedNodeId = null;
        closePopover();
        applyHighlight();
      }
    };
    viewportEl.addEventListener('pointerup', endPan);
    viewportEl.addEventListener('pointercancel', endPan);

    nodeEls.forEach((el, nodeId) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.button === 1 || e.target.closest('button, input, label, select, a')) return;
        e.stopPropagation();
        const p = positions[nodeId];
        if (!p) return;
        activeNodeDrag = { nodeId, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, originX: p.x, originY: p.y, moved: false };
        el.classList.add('is-dragging');
        try { el.setPointerCapture(e.pointerId); } catch (_err) {}
      });

      el.addEventListener('pointermove', (e) => {
        if (!activeNodeDrag || activeNodeDrag.nodeId !== nodeId || e.pointerId !== activeNodeDrag.pointerId) return;
        if (Math.hypot(e.clientX - activeNodeDrag.startX, e.clientY - activeNodeDrag.startY) > DRAG_THRESHOLD) activeNodeDrag.moved = true;
        positions[nodeId] = {
          x: snapVal(activeNodeDrag.originX + (e.clientX - activeNodeDrag.startX) / vs.zoom, vs.snap),
          y: snapVal(activeNodeDrag.originY + (e.clientY - activeNodeDrag.startY) / vs.zoom, vs.snap)
        };
        applyNodePosition(nodeId);
        updateEdgesForNode(nodeId);
        renderMinimap();
        if (vs.popoverNodeId === nodeId) positionPopover();
      });

      const endDrag = (e) => {
        if (!activeNodeDrag || activeNodeDrag.nodeId !== nodeId || e.pointerId !== activeNodeDrag.pointerId) return;
        const drag = activeNodeDrag;
        activeNodeDrag = null;
        el.classList.remove('is-dragging');
        try { el.releasePointerCapture(e.pointerId); } catch (_err) {}
        if (drag.moved) {
          updateAllEdges();
          renderMinimap();
          if (typeof options.onPositionChange === 'function') options.onPositionChange(graphId, nodeId, { ...positions[nodeId] });
        } else {
          vs.selectedNodeId = vs.selectedNodeId === nodeId ? null : nodeId;
          applyHighlight();
        }
      };
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);

      el.addEventListener('dblclick', (e) => {
        if (e.target.closest('button, input')) return;
        e.stopPropagation();
        openPopover(nodeId);
      });

      const editBtn = el.querySelector('[data-gc-edit]');
      if (editBtn) {
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (vs.popoverNodeId === nodeId) closePopover();
          else openPopover(nodeId);
        });
      }
      const checkBtn = el.querySelector('[data-gc-check]');
      if (checkBtn) {
        checkBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (typeof options.onToggleCheck === 'function') options.onToggleCheck(nodeId);
        });
      }
    });

    viewportEl.addEventListener('wheel', (e) => {
      if (e.target.closest('.gc-popover')) return;
      e.preventDefault();
      zoomAt(vs.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY);
    }, { passive: false });

    const jumpFromMinimap = (e) => {
      if (!minimapTransform) return;
      const rect = minimapEl.getBoundingClientRect();
      const wx = (e.clientX - rect.left - minimapTransform.ox) / minimapTransform.scale;
      const wy = (e.clientY - rect.top - minimapTransform.oy) / minimapTransform.scale;
      vs.panX = (viewportEl.clientWidth || 800) / 2 - wx * vs.zoom;
      vs.panY = (viewportEl.clientHeight || 600) / 2 - wy * vs.zoom;
      applyCamera();
    };
    minimapEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      activeMinimapDrag = true;
      try { minimapEl.setPointerCapture(e.pointerId); } catch (_err) {}
      jumpFromMinimap(e);
    });
    minimapEl.addEventListener('pointermove', (e) => { if (activeMinimapDrag) jumpFromMinimap(e); });
    minimapEl.addEventListener('pointerup', (e) => {
      if (!activeMinimapDrag) return;
      activeMinimapDrag = false;
      try { minimapEl.releasePointerCapture(e.pointerId); } catch (_err) {}
    });

    rootEl.querySelector('[data-gc="auto-layout"]').addEventListener('click', () => {
      if (typeof options.onResetLayout === 'function') options.onResetLayout(graphId);
      positions = computeAutoLayout(nodes, edges, heightMap, null);
      nodes.forEach((n) => applyNodePosition(n.id));
      updateAllEdges();
      fitToView();
    });
    rootEl.querySelector('[data-gc="fit"]').addEventListener('click', fitToView);
    rootEl.querySelector('[data-gc="zoom-in"]').addEventListener('click', () => zoomAt(vs.zoom * 1.18));
    rootEl.querySelector('[data-gc="zoom-out"]').addEventListener('click', () => zoomAt(vs.zoom / 1.18));
    rootEl.querySelector('[data-gc="zoom-reset"]').addEventListener('click', () => zoomAt(1));
    snapBtn.addEventListener('click', () => {
      vs.snap = !vs.snap;
      snapBtn.classList.toggle('is-active', vs.snap);
    });
    animBtn.addEventListener('click', () => {
      vs.animate = !vs.animate;
      animBtn.classList.toggle('is-active', vs.animate);
      viewportEl.classList.toggle('is-animating', vs.animate);
    });
    rootEl.querySelector('[data-gc="export-svg"]').addEventListener('click', exportSvg);

    const toggleFullscreen = () => {
      const nextFs = !rootEl.classList.contains('is-fullscreen');
      rootEl.classList.toggle('is-fullscreen', nextFs);
      rootEl.classList.toggle('gc-fullscreen', nextFs);
      fsBtn.classList.toggle('is-active', nextFs);
      fsBtn.textContent = nextFs ? '✕' : '⛶';
      fsBtn.title = nextFs ? labels.exitFullscreen : labels.fullscreen;
      if (nextFs && rootEl.requestFullscreen) rootEl.requestFullscreen().catch(() => {});
      else if (!nextFs && document.fullscreenElement === rootEl && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      requestAnimationFrame(() => applyCamera());
    };
    fsBtn.addEventListener('click', toggleFullscreen);

    const onFullscreenChange = () => {
      if (!document.fullscreenElement && rootEl.classList.contains('is-fullscreen')) {
        rootEl.classList.remove('is-fullscreen', 'gc-fullscreen');
        fsBtn.classList.remove('is-active');
        fsBtn.textContent = '⛶';
        requestAnimationFrame(() => applyCamera());
      }
    };
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (vs.popoverNodeId) closePopover();
      else if (rootEl.classList.contains('is-fullscreen') && !document.fullscreenElement) toggleFullscreen();
      else if (vs.selectedNodeId) { vs.selectedNodeId = null; applyHighlight(); }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    let lastHadSize = viewportEl.clientWidth > 0;
    let resizeObs = null;
    if (typeof ResizeObserver === 'function') {
      resizeObs = new ResizeObserver(() => {
        const hasSize = viewportEl.clientWidth > 0;
        if (!lastHadSize && hasSize) {
          nodes.forEach((n) => {
            const el = nodeEls.get(n.id);
            if (el && el.offsetHeight > 40) heightMap.set(n.id, el.offsetHeight);
          });
          if (!Object.keys(savedPositions).length) {
            positions = computeAutoLayout(nodes, edges, heightMap, savedPositions);
            nodes.forEach((n) => applyNodePosition(n.id));
            updateAllEdges();
          }
          fitToView();
        } else if (hasSize) {
          renderMinimap();
          if (vs.popoverNodeId) positionPopover();
        }
        lastHadSize = hasSize;
      });
      resizeObs.observe(viewportEl);
    }

    const cleanup = () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (resizeObs) resizeObs.disconnect();
    };
    containerEl.__gcCleanup = cleanup;

    return {
      fitToView,
      resetLayout: () => {
        positions = computeAutoLayout(nodes, edges, heightMap, null);
        nodes.forEach((n) => applyNodePosition(n.id));
        updateAllEdges();
        fitToView();
      },
      exportSvg,
      destroy: cleanup
    };
  }

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.graphCanvas = { mount };
})(window);
