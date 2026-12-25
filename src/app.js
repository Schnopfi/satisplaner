(function (root) {
  'use strict';

  const STORAGE_KEY_V2 = 'satisplaner_v2_state';
  const STORAGE_KEY_V1 = 'satisplaner_v1_state';
  const SHARE_HASH_PREFIX = '#plan=';

  let idCounter = 1;
  function uid(prefix) {
    return `${prefix || 'n'}_${Date.now().toString(36)}_${idCounter++}`;
  }

  function createDefaultState() {
    return {
      version: 2,
      lang: 'de',
      view: 'power',
      powerType: 'nuclear',
      resultTab: 'resources',
      checklistFilter: 'all',
      nodes: {
        nuclear: [
          { id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }
        ],
        fuel: [
          { id: uid('o'), purity: 'pure', clock: 250, pipe: 'mk2' }
        ],
        coal: [
          { id: uid('c'), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' },
          { id: uid('c'), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' }
        ]
      },
      logistics: {
        maxBelt: 'mk6',
        maxPipe: 'mk2'
      },
      options: {
        uraniumCellRecipe: 'std',
        uraniumRodRecipe: 'std',
        wasteStrategy: 'store',
        plutoniumCellRecipe: 'std',
        plutoniumRodRecipe: 'std',
        fuelPath: 'rocket_nitro',
        coalPath: 'coal_std',
        genClock: 100,
        expandRaw: false,
        clockMode: 'standard',
        customClock: 100
      },
      overrides: {},
      positions: {},
      checklist: {},
      itemPlanner: {
        targets: [
          { id: uid('t'), item: 'heavy_modular_frame', rate: 10 }
        ],
        selectedRecipes: {},
        clockMode: 'optimal_balanced',
        customClock: 100,
        resultTab: 'graph',
        checklistFilter: 'all'
      }
    };
  }

  const PRESETS = [
    {
      id: 'uranium_1normal',
      apply(state) {
        state.view = 'power';
        state.powerType = 'nuclear';
        state.nodes.nuclear = [{ id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }];
        state.options.uraniumCellRecipe = 'std';
        state.options.uraniumRodRecipe = 'std';
        state.options.wasteStrategy = 'store';
        state.options.plutoniumCellRecipe = 'std';
        state.options.plutoniumRodRecipe = 'std';
        state.options.genClock = 100;
      }
    },
    {
      id: 'uranium_maxmap',
      apply(state) {
        state.view = 'power';
        state.powerType = 'nuclear';
        state.nodes.nuclear = [
          { id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid('u'), purity: 'impure', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid('u'), purity: 'impure', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid('u'), purity: 'impure', miner: 'mk3', clock: 250, belt: 'mk6' }
        ];
        state.options.uraniumCellRecipe = 'alt';
        state.options.uraniumRodRecipe = 'alt';
        state.options.wasteStrategy = 'store';
        state.options.genClock = 100;
      }
    },
    {
      id: 'uranium_sink',
      apply(state) {
        state.view = 'power';
        state.powerType = 'nuclear';
        state.nodes.nuclear = [{ id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }];
        state.options.uraniumCellRecipe = 'alt';
        state.options.uraniumRodRecipe = 'alt';
        state.options.wasteStrategy = 'sink';
        state.options.plutoniumCellRecipe = 'std';
        state.options.plutoniumRodRecipe = 'alt';
        state.options.genClock = 100;
      }
    },
    {
      id: 'uranium_ficsonium',
      apply(state) {
        state.view = 'power';
        state.powerType = 'nuclear';
        state.nodes.nuclear = [{ id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }];
        state.options.uraniumCellRecipe = 'alt';
        state.options.uraniumRodRecipe = 'alt';
        state.options.wasteStrategy = 'ficsonium';
        state.options.plutoniumCellRecipe = 'std';
        state.options.plutoniumRodRecipe = 'alt';
        state.options.genClock = 100;
      }
    },
    {
      id: 'oil_nitro',
      apply(state) {
        state.view = 'power';
        state.powerType = 'fuel';
        state.nodes.fuel = [{ id: uid('o'), purity: 'pure', clock: 250, pipe: 'mk2' }];
        state.options.fuelPath = 'rocket_nitro';
        state.options.genClock = 100;
      }
    },
    {
      id: 'coal_early',
      apply(state) {
        state.view = 'power';
        state.powerType = 'coal';
        state.nodes.coal = [
          { id: uid('c'), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' },
          { id: uid('c'), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' }
        ];
        state.options.coalPath = 'coal_std';
        state.options.genClock = 100;
      }
    }
  ];

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.PRESETS = PRESETS;

  /* ------------------------------------------------------------------------
     State Normalization, Migration & Persistence
     ------------------------------------------------------------------------ */
  function isPlainObject(val) {
    return !!val && typeof val === 'object' && !Array.isArray(val);
  }

  function clamp(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function normalizeState(raw) {
    const def = createDefaultState();
    if (!isPlainObject(raw)) return def;

    const merged = {
      ...def,
      ...raw,
      version: 2,
      lang: raw.lang === 'en' ? 'en' : 'de',
      view: raw.view === 'items' ? 'items' : 'power',
      powerType: ['nuclear', 'fuel', 'coal'].includes(raw.powerType) ? raw.powerType : 'nuclear',
      resultTab: ['resources', 'machines', 'flow', 'compare', 'costs', 'checklist'].includes(raw.resultTab)
        ? raw.resultTab
        : 'resources',
      checklistFilter: ['all', 'open', 'done'].includes(raw.checklistFilter) ? raw.checklistFilter : 'all',
      nodes: {
        nuclear: Array.isArray(raw.nodes && raw.nodes.nuclear) ? raw.nodes.nuclear : def.nodes.nuclear,
        fuel: Array.isArray(raw.nodes && raw.nodes.fuel) ? raw.nodes.fuel : def.nodes.fuel,
        coal: Array.isArray(raw.nodes && raw.nodes.coal) ? raw.nodes.coal : def.nodes.coal
      },
      logistics: {
        ...def.logistics,
        ...(isPlainObject(raw.logistics) ? raw.logistics : {})
      },
      options: {
        ...def.options,
        ...(isPlainObject(raw.options) ? raw.options : {})
      },
      overrides: isPlainObject(raw.overrides) ? raw.overrides : {},
      positions: isPlainObject(raw.positions) ? raw.positions : {},
      checklist: isPlainObject(raw.checklist) ? raw.checklist : {},
      itemPlanner: {
        ...def.itemPlanner,
        ...(isPlainObject(raw.itemPlanner) ? raw.itemPlanner : {})
      }
    };

    // Validate options
    if (!['standard', 'custom', 'optimal_balanced', 'optimal_compact'].includes(merged.options.clockMode)) {
      merged.options.clockMode = 'standard';
    }
    merged.options.customClock = clamp(merged.options.customClock, 1, 250, 100);
    merged.options.genClock = clamp(merged.options.genClock, 1, 250, 100);

    // Validate itemPlanner
    if (!Array.isArray(merged.itemPlanner.targets) || merged.itemPlanner.targets.length === 0) {
      merged.itemPlanner.targets = def.itemPlanner.targets;
    } else {
      merged.itemPlanner.targets = merged.itemPlanner.targets.map((tgt) => ({
        id: tgt && tgt.id ? String(tgt.id) : uid('t'),
        item: tgt && tgt.item ? String(tgt.item) : 'heavy_modular_frame',
        rate: clamp(tgt && tgt.rate, 0.1, 100000, 10)
      }));
    }
    if (!isPlainObject(merged.itemPlanner.selectedRecipes)) {
      merged.itemPlanner.selectedRecipes = {};
    }
    if (!['standard', 'custom', 'optimal_balanced', 'optimal_compact'].includes(merged.itemPlanner.clockMode)) {
      merged.itemPlanner.clockMode = 'optimal_balanced';
    }
    merged.itemPlanner.customClock = clamp(merged.itemPlanner.customClock, 1, 250, 100);
    if (!['graph', 'resources', 'machines', 'costs', 'checklist'].includes(merged.itemPlanner.resultTab)) {
      merged.itemPlanner.resultTab = 'graph';
    }
    if (!['all', 'open', 'done'].includes(merged.itemPlanner.checklistFilter)) {
      merged.itemPlanner.checklistFilter = 'all';
    }

    return merged;
  }

  /* ------------------------------------------------------------------------
     URL-Hash Share Encoding (UTF-8 safe Base64URL)
     ------------------------------------------------------------------------ */
  function encodeStateToHash(s) {
    // Strip transient empty maps for shorter URLs
    const compact = {
      ...s,
      overrides: Object.keys(s.overrides || {}).length ? s.overrides : undefined,
      positions: Object.keys(s.positions || {}).length ? s.positions : undefined,
      checklist: Object.keys(s.checklist || {}).length ? s.checklist : undefined
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeStateFromHash(hash) {
    if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) return null;
    try {
      let b64 = hash.slice(SHARE_HASH_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      if (!isPlainObject(parsed)) return null;
      return normalizeState(parsed);
    } catch {
      return null;
    }
  }

  function loadInitialState() {
    // 1. Check URL-Hash share link first
    const fromHash = decodeStateFromHash(window.location.hash);
    if (fromHash) {
      return { state: fromHash, source: 'share' };
    }

    // 2. Check v2 localStorage
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        return { state: normalizeState(JSON.parse(rawV2)), source: 'v2' };
      }
    } catch {
      // Ignore corrupt storage
    }

    // 3. Migrate from v1 localStorage if present
    try {
      const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const migrated = normalizeState(JSON.parse(rawV1));
        saveState(migrated);
        return { state: migrated, source: 'migrated' };
      }
    } catch {
      // Ignore corrupt v1 storage
    }

    return { state: createDefaultState(), source: 'default' };
  }

  function saveState(s) {
    try {
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(s));
    } catch {
      // Ignore storage quota errors
    }
  }

  /* ------------------------------------------------------------------------
     Toast Notifications
     ------------------------------------------------------------------------ */
  function showToast(message, kind) {
    const container = document.getElementById('toastContainer');
    if (!container || !message) return;
    const toast = document.createElement('div');
    const safeKind = ['success', 'info', 'warn', 'error'].includes(kind) ? kind : 'info';
    toast.className = `toast toast-${safeKind}`;
    const icon = safeKind === 'success' ? '✓' : safeKind === 'warn' ? '⚠' : safeKind === 'error' ? '✕' : 'ℹ';
    toast.innerHTML = `<span class="mono" style="font-weight:700;">${icon}</span><span></span>`;
    toast.lastChild.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     Clipboard & Export Helpers
     ------------------------------------------------------------------------ */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch {
        return false;
      }
    }
  }

  function getT() {
    const i18n = root.SatisPlaner.i18n || {};
    return i18n[state.lang] || i18n.de || { items: {}, buildings: {} };
  }

  function buildPowerMarkdown(s, result) {
    const t = getT();
    const fmt = (root.SatisPlaner.render && root.SatisPlaner.render.fmt) || ((v) => String(Math.round(v * 100) / 100));
    const fmtMW = (root.SatisPlaner.render && root.SatisPlaner.render.fmtMW) || ((v) => `${Math.round(v)} MW`);
    const fluids = (root.SatisPlaner.gameData && root.SatisPlaner.gameData.FLUIDS) || new Set();
    const unit = s.powerType === 'fuel' ? 'm³/min' : '/min';
    const lines = [
      `# SatisPlaner Power Blueprint (${s.powerType.toUpperCase()})`,
      '',
      `- **Eingang:** ${fmt(result.totalInput, 1)} ${unit} ${(t.items && t.items[result.inputItem]) || result.inputItem} (${result.nodeSummary.count} Nodes)`,
      `- **Brutto:** ${fmtMW(result.grossMW)}`,
      `- **Eigenverbrauch:** -${fmtMW(result.selfPowerMW)}${result.peakMW > result.avgMW ? ` (Peak: ${fmtMW(result.peakMW)})` : ''}`,
      `- **Netto:** ${fmtMW(result.netMW)}`,
      `- **Kraftwerke:** ${result.plants.totalCount}× ${(t.buildings && t.buildings[result.plants.building]) || result.plants.building} (${fmt(result.plants.exactCount, 2)} exakt @ ${s.options.genClock}%)`,
      `- **Taktmodus:** ${s.options.clockMode}${s.options.clockMode === 'custom' ? ` (${s.options.customClock}%)` : ''}`,
      `- **Wasser (netto):** ${fmt(result.water.net, 1)} m³/min (${result.water.extractorsCount}× Wasserextraktor, ${result.water.pipesMk2}× Mk.2 Pipe)`,
      `- **Gebäude gesamt:** ${result.totalBuildings} | **Power Shards:** ${result.totalShards}${result.totalSomersloops ? ` | **Somersloops:** ${result.totalSomersloops}` : ''}`,
      '',
      '## Zulieferer / Rohstoffe'
    ];
    for (const [item, val] of Object.entries(result.supplies || {})) {
      const u = fluids.has(item) ? 'm³/min' : '/min';
      lines.push(`- ${(t.items && t.items[item]) || item}: **${fmt(val, 2)} ${u}**`);
    }
    if (result.constructionCosts && Object.keys(result.constructionCosts).length) {
      lines.push('', '## Baukosten');
      for (const [item, qty] of Object.entries(result.constructionCosts)) {
        lines.push(`- ${(t.items && t.items[item]) || item}: **${fmt(qty, 0)}×**`);
      }
    }
    return lines.join('\n');
  }

  function buildItemMarkdown(s, itemResult, powerResult) {
    const t = getT();
    const fmt = (root.SatisPlaner.render && root.SatisPlaner.render.fmt) || ((v) => String(Math.round(v * 100) / 100));
    const fmtMW = (root.SatisPlaner.render && root.SatisPlaner.render.fmtMW) || ((v) => `${Math.round(v)} MW`);
    const fluids = (root.SatisPlaner.gameData && root.SatisPlaner.gameData.FLUIDS) || new Set();
    const lines = [
      '# SatisPlaner Item Factory Blueprint',
      '',
      '## Ziel-Items',
      ...s.itemPlanner.targets.map((tgt) => `- **${fmt(tgt.rate, 2)}/min** ${(t.items && t.items[tgt.item]) || tgt.item}`),
      '',
      `- **Strombedarf:** ${fmtMW(itemResult.totalPowerMW)}${itemResult.peakPowerMW > itemResult.totalPowerMW ? ` (Peak: ${fmtMW(itemResult.peakPowerMW)})` : ''}`,
      `- **Power-Grid-Link:** ${powerResult ? fmtMW(powerResult.netMW - itemResult.totalPowerMW) : '—'} Bilanz`,
      `- **Gebäude gesamt:** ${itemResult.totalBuildings} | **Power Shards:** ${itemResult.totalShards} | **Somersloops:** ${itemResult.totalSomersloops || 0}`,
      `- **AWESOME Sink Punkte:** ${fmt(itemResult.sinkPointsPerMin || 0, 0)}/min`,
      '',
      '## Rohstoffe'
    ];
    for (const [item, val] of Object.entries(itemResult.rawResources || {})) {
      const u = fluids.has(item) ? 'm³/min' : '/min';
      lines.push(`- ${(t.items && t.items[item]) || item}: **${fmt(val, 2)} ${u}**`);
    }
    if (itemResult.constructionCosts && Object.keys(itemResult.constructionCosts).length) {
      lines.push('', '## Baukosten');
      for (const [item, qty] of Object.entries(itemResult.constructionCosts)) {
        lines.push(`- ${(t.items && t.items[item]) || item}: **${fmt(qty, 0)}×**`);
      }
    }
    return lines.join('\n');
  }

  /* ------------------------------------------------------------------------
     App Actions (shared cleanly with UI modules without circular deps)
     ------------------------------------------------------------------------ */
  let state = createDefaultState();
  let lastPowerResult = null;
  let lastItemResult = null;

  function findNode(id) {
    return (state.nodes[state.powerType] || []).find((n) => n.id === id);
  }

  function findTarget(id) {
    return (state.itemPlanner.targets || []).find((tgt) => tgt.id === id);
  }

  function update() {
    saveState(state);
    try {
      if (root.SatisPlaner.calc && typeof root.SatisPlaner.calc.calculate === 'function') {
        lastPowerResult = root.SatisPlaner.calc.calculate(state);
      }
    } catch (err) {
      console.error('SatisPlaner power calc error:', err);
    }
    try {
      if (root.SatisPlaner.itemCalc && typeof root.SatisPlaner.itemCalc.calculate === 'function') {
        lastItemResult = root.SatisPlaner.itemCalc.calculate(state);
      }
    } catch (err) {
      console.error('SatisPlaner item calc error:', err);
    }
    if (root.SatisPlaner.render && typeof root.SatisPlaner.render.render === 'function') {
      root.SatisPlaner.render.render(state, lastPowerResult, lastItemResult);
    }
  }

  function onPositionChange(graphId, nodeId, pos) {
    if (!graphId || !nodeId || !pos) return;
    if (!state.positions[graphId]) state.positions[graphId] = {};
    state.positions[graphId][nodeId] = {
      x: Math.round(Number(pos.x) || 0),
      y: Math.round(Number(pos.y) || 0)
    };
    saveState(state);
  }

  function onResetLayout(graphId) {
    if (!graphId) return;
    delete state.positions[graphId];
    showToast(getT().toastLayoutReset || (state.lang === 'en' ? 'Graph layout reset' : 'Graph-Layout zurückgesetzt'), 'info');
    update();
  }

  function onOverrideChange(nodeId, patch) {
    if (!nodeId) return;
    if (patch === null) {
      delete state.overrides[nodeId];
      showToast(getT().toastOverrideReset || (state.lang === 'en' ? 'Node override cleared' : 'Node-Override entfernt'), 'info');
    } else if (isPlainObject(patch)) {
      const next = { ...(state.overrides[nodeId] || {}) };
      if ('clock' in patch) {
        if (patch.clock === null || patch.clock === undefined) delete next.clock;
        else next.clock = clamp(patch.clock, 1, 250, 100);
      }
      if ('somersloops' in patch) {
        if (patch.somersloops === null || patch.somersloops === undefined || Number(patch.somersloops) <= 0) {
          delete next.somersloops;
        } else {
          next.somersloops = Math.max(0, Math.round(Number(patch.somersloops) || 0));
        }
      }
      if (Object.keys(next).length === 0) delete state.overrides[nodeId];
      else state.overrides[nodeId] = next;
    }
    update();
  }

  function onToggleCheck(nodeId) {
    if (!nodeId) return;
    if (state.checklist[nodeId]) delete state.checklist[nodeId];
    else state.checklist[nodeId] = true;
    update();
  }

  function switchView(view) {
    if (view !== 'power' && view !== 'items') return;
    if (state.view === view) return;
    state.view = view;
    update();
  }

  async function copyShareLink() {
    try {
      const encoded = encodeStateToHash(state);
      const url = `${window.location.href.split('#')[0]}${SHARE_HASH_PREFIX}${encoded}`;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', `${SHARE_HASH_PREFIX}${encoded}`);
      }
      const ok = await copyText(url);
      if (ok) {
        showToast(getT().toastShareCopied || (state.lang === 'en' ? 'Share link copied to clipboard!' : 'Share-Link in die Zwischenablage kopiert!'), 'success');
      } else {
        showToast(state.lang === 'en' ? 'URL updated — copy from address bar.' : 'URL aktualisiert — aus Adressleiste kopieren.', 'info');
      }
    } catch {
      showToast(state.lang === 'en' ? 'Failed to create share link.' : 'Share-Link konnte nicht erstellt werden.', 'error');
    }
  }

  function exportJson() {
    try {
      const json = JSON.stringify(state, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'satisplaner-plan.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(getT().toastJsonExported || (state.lang === 'en' ? 'Exported satisplaner-plan.json' : 'satisplaner-plan.json exportiert'), 'success');
    } catch {
      showToast(state.lang === 'en' ? 'JSON export failed.' : 'JSON-Export fehlgeschlagen.', 'error');
    }
  }

  function importJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!isPlainObject(parsed)) throw new Error('Invalid JSON root');
        state = normalizeState(parsed);
        showToast(getT().toastJsonImported || (state.lang === 'en' ? 'Plan imported successfully!' : 'Plan erfolgreich importiert!'), 'success');
        update();
      } catch {
        showToast(getT().toastJsonInvalid || (state.lang === 'en' ? 'Invalid JSON plan file.' : 'Ungültige JSON-Plan-Datei.'), 'error');
      }
    };
    reader.onerror = () => {
      showToast(state.lang === 'en' ? 'Could not read file.' : 'Datei konnte nicht gelesen werden.', 'error');
    };
    reader.readAsText(file);
  }

  const appActions = {
    onPositionChange,
    onResetLayout,
    onOverrideChange,
    onToggleCheck,
    showToast,
    switchView,
    copyShareLink,
    exportJson,
    importJson
  };
  root.SatisPlaner.appActions = appActions;
  root.SatisPlaner.graphCallbacks = appActions;

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Top nav view tabs
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view === 'items' ? 'items' : 'power';
        update();
      });
    });

    // Language toggle
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang === 'en' ? 'en' : 'de';
        document.documentElement.lang = state.lang;
        update();
      });
    });

    // Preset selector
    const presetSelect = document.getElementById('presetSelect');
    if (presetSelect) {
      presetSelect.addEventListener('change', (e) => {
        const preset = PRESETS.find((p) => p.id === e.target.value);
        if (!preset) return;
        preset.apply(state);
        e.target.value = '';
        showToast(state.lang === 'en' ? 'Preset loaded' : 'Preset geladen', 'info');
        update();
      });
    }

    // Share Link
    const shareBtn = document.getElementById('shareLinkBtn');
    if (shareBtn) {
      shareBtn.addEventListener('click', copyShareLink);
    }

    // JSON Export
    const exportBtn = document.getElementById('exportJsonBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', exportJson);
    }

    // JSON Import
    const importBtn = document.getElementById('importJsonBtn');
    const importInput = document.getElementById('importJsonInput');
    if (importBtn && importInput) {
      importBtn.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) importJson(file);
        e.target.value = '';
      });
    }

    // Reset button
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state = createDefaultState();
        if (window.location.hash && window.location.hash.startsWith(SHARE_HASH_PREFIX) && window.history.replaceState) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        showToast(state.lang === 'en' ? 'Workspace reset' : 'Planung zurückgesetzt', 'info');
        update();
      });
    }

    // Copy Markdown Blueprint
    const copyBtn = document.getElementById('copyBlueprintBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const md = state.view === 'items' && lastItemResult
          ? buildItemMarkdown(state, lastItemResult, lastPowerResult)
          : lastPowerResult
            ? buildPowerMarkdown(state, lastPowerResult)
            : '';
        if (!md) return;
        const ok = await copyText(md);
        const t = getT();
        showToast(ok ? (t.copiedBlueprint || (state.lang === 'en' ? 'Blueprint copied!' : 'Bauplan kopiert!')) : (state.lang === 'en' ? 'Copy failed' : 'Kopieren fehlgeschlagen'), ok ? 'success' : 'error');
        const labelEl = document.getElementById('copyBlueprintLabel');
        if (labelEl && ok) {
          const prev = labelEl.textContent;
          labelEl.textContent = t.copiedBlueprint || 'Kopiert!';
          setTimeout(() => { labelEl.textContent = prev; }, 1600);
        }
      });
    }

    // Power type tabs
    document.querySelectorAll('.type-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.powerType = btn.dataset.type;
        update();
      });
    });

    // Add node button
    const addNodeBtn = document.getElementById('addNodeBtn');
    if (addNodeBtn) {
      addNodeBtn.addEventListener('click', () => {
        const list = state.nodes[state.powerType];
        const maxBelt = state.logistics.maxBelt || 'mk6';
        const maxPipe = state.logistics.maxPipe || 'mk2';
        if (state.powerType === 'fuel') {
          list.push({ id: uid('o'), purity: 'normal', clock: 100, pipe: maxPipe });
        } else if (state.powerType === 'coal') {
          list.push({ id: uid('c'), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' });
        } else {
          list.push({ id: uid('u'), purity: 'normal', miner: 'mk3', clock: 250, belt: maxBelt });
        }
        update();
      });
    }

    // Delegated click handlers (Power Planer + Item Planer)
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      // Power Planer actions
      if (action === 'remove-node') {
        const id = target.dataset.id;
        state.nodes[state.powerType] = state.nodes[state.powerType].filter((n) => n.id !== id);
        update();
      } else if (action === 'dup-node') {
        const node = findNode(target.dataset.id);
        if (node) {
          state.nodes[state.powerType].push({ ...node, id: uid('n') });
          update();
        }
      } else if (action === 'node-clock-preset') {
        const node = findNode(target.dataset.id);
        if (node) {
          node.clock = clamp(target.dataset.value, 1, 250, 100);
          update();
        }
      } else if (action === 'gen-clock-preset') {
        state.options.genClock = clamp(target.dataset.value, 1, 250, 100);
        update();
      } else if (action === 'custom-clock-preset') {
        state.options.customClock = clamp(target.dataset.value, 1, 250, 100);
        state.options.clockMode = 'custom';
        update();
      } else if (action === 'res-tab') {
        state.resultTab = target.dataset.tab;
        update();
      } else if (action === 'apply-compare') {
        try {
          const opts = JSON.parse(target.dataset.opts);
          Object.assign(state.options, opts);
          showToast(state.lang === 'en' ? 'Strategy applied' : 'Strategie übernommen', 'success');
          update();
        } catch {
          // Ignore invalid JSON
        }
      } else if (action === 'reset-override') {
        onOverrideChange(target.dataset.id, null);
      } else if (action === 'checklist-toggle') {
        // Avoid double toggle if user clicked directly on checkbox handled by change
        if (e.target.tagName === 'INPUT' && e.target.type === 'checkbox') return;
        onToggleCheck(target.dataset.id);
      } else if (action === 'checklist-filter') {
        const scope = target.dataset.scope;
        const filter = target.dataset.filter;
        if (['all', 'open', 'done'].includes(filter)) {
          if (scope === 'items') state.itemPlanner.checklistFilter = filter;
          else state.checklistFilter = filter;
          update();
        }
      } else if (action === 'checklist-reset') {
        const scope = target.dataset.scope;
        const res = scope === 'items' ? lastItemResult : lastPowerResult;
        if (res && res.graphModel && Array.isArray(res.graphModel.nodes)) {
          for (const n of res.graphModel.nodes) {
            delete state.checklist[n.id];
          }
        } else {
          state.checklist = {};
        }
        showToast(state.lang === 'en' ? 'Checklist reset' : 'Checkliste zurückgesetzt', 'info');
        update();
      }
      // Item Planer (Phase 2) actions
      else if (action === 'item-preset') {
        const presetId = target.dataset.presetId;
        const presets = (root.SatisPlaner.itemRecipes && root.SatisPlaner.itemRecipes.ITEM_PRESETS) || [];
        const preset = presets.find((p) => p.id === presetId);
        if (preset) {
          state.itemPlanner.targets = (preset.targets || []).map((tgt) => ({
            id: uid('t'),
            item: tgt.item,
            rate: clamp(tgt.rate, 0.1, 100000, 10)
          }));
          if (isPlainObject(preset.selectedRecipes)) {
            state.itemPlanner.selectedRecipes = { ...preset.selectedRecipes };
          }
          if (preset.clockMode) state.itemPlanner.clockMode = preset.clockMode;
          showToast(state.lang === 'en' ? 'Factory preset loaded' : 'Fabrik-Preset geladen', 'info');
          update();
        }
      } else if (action === 'item-target-add') {
        const nextItem = target.dataset.item || 'reinforced_iron_plate';
        const defaultRate = Number(target.dataset.rate) || 10;
        state.itemPlanner.targets.push({ id: uid('t'), item: nextItem, rate: clamp(defaultRate, 0.1, 100000, 10) });
        update();
      } else if (action === 'item-target-dup') {
        const tgt = findTarget(target.dataset.id);
        if (tgt) {
          state.itemPlanner.targets.push({ ...tgt, id: uid('t') });
          update();
        }
      } else if (action === 'item-target-remove') {
        const id = target.dataset.id;
        if (state.itemPlanner.targets.length > 1) {
          state.itemPlanner.targets = state.itemPlanner.targets.filter((tgt) => tgt.id !== id);
        } else {
          showToast(state.lang === 'en' ? 'At least one target item is required.' : 'Mindestens ein Ziel-Item erforderlich.', 'warn');
        }
        update();
      } else if (action === 'item-custom-clock-preset') {
        state.itemPlanner.customClock = clamp(target.dataset.value, 1, 250, 100);
        state.itemPlanner.clockMode = 'custom';
        update();
      } else if (action === 'item-recipe-reset') {
        state.itemPlanner.selectedRecipes = {};
        showToast(state.lang === 'en' ? 'All recipes reset to default' : 'Alle Rezepte auf Standard zurückgesetzt', 'info');
        update();
      } else if (action === 'item-res-tab') {
        state.itemPlanner.resultTab = target.dataset.tab;
        update();
      } else if (action === 'item-jump-power') {
        state.view = 'power';
        update();
      }
    });

    // Delegated change handlers
    document.addEventListener('change', (e) => {
      const target = e.target;
      if (target.id === 'expandRawToggle') {
        state.options.expandRaw = !!target.checked;
        update();
        return;
      }

      const action = target.dataset && target.dataset.action;
      if (!action) return;

      // Power Planer
      if (action === 'node-purity') {
        const node = findNode(target.dataset.id);
        if (node) { node.purity = target.value; update(); }
      } else if (action === 'node-miner') {
        const node = findNode(target.dataset.id);
        if (node) { node.miner = target.value; update(); }
      } else if (action === 'node-belt') {
        const node = findNode(target.dataset.id);
        if (node) { node.belt = target.value; update(); }
      } else if (action === 'node-pipe') {
        const node = findNode(target.dataset.id);
        if (node) { node.pipe = target.value; update(); }
      } else if (action === 'node-clock') {
        const node = findNode(target.dataset.id);
        if (node) { node.clock = clamp(target.value, 1, 250, 100); update(); }
      } else if (action === 'opt') {
        state.options[target.dataset.key] = target.value;
        update();
      } else if (action === 'gen-clock') {
        state.options.genClock = clamp(target.value, 1, 250, 100);
        update();
      } else if (action === 'logistics-belt') {
        state.logistics.maxBelt = target.value;
        update();
      } else if (action === 'logistics-pipe') {
        state.logistics.maxPipe = target.value;
        update();
      } else if (action === 'clock-mode') {
        state.options.clockMode = target.value;
        update();
      } else if (action === 'custom-clock') {
        state.options.customClock = clamp(target.value, 1, 250, 100);
        update();
      } else if (action === 'checklist-toggle' && target.type === 'checkbox') {
        onToggleCheck(target.dataset.id);
      }
      // Item Planer
      else if (action === 'item-target-item') {
        const tgt = findTarget(target.dataset.id);
        if (tgt) { tgt.item = target.value; update(); }
      } else if (action === 'item-target-rate') {
        const tgt = findTarget(target.dataset.id);
        if (tgt) { tgt.rate = clamp(target.value, 0.1, 100000, 1); update(); }
      } else if (action === 'item-clock-mode') {
        state.itemPlanner.clockMode = target.value;
        update();
      } else if (action === 'item-custom-clock') {
        state.itemPlanner.customClock = clamp(target.value, 1, 250, 100);
        update();
      } else if (action === 'item-recipe-select') {
        const itemId = target.dataset.item;
        if (itemId) {
          if (!target.value) delete state.itemPlanner.selectedRecipes[itemId];
          else state.itemPlanner.selectedRecipes[itemId] = target.value;
          update();
        }
      }
    });

    // Keyboard shortcuts: 1 = Power Planer, 2 = Item Planer (when not typing)
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement;
      if (el) {
        const tag = el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return;
      }
      if (e.key === '1') {
        switchView('power');
      } else if (e.key === '2') {
        switchView('items');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const loaded = loadInitialState();
    state = loaded.state;
    document.documentElement.lang = state.lang;
    bindEvents();
    update();
    if (loaded.source === 'share') {
      showToast(state.lang === 'en' ? 'Shared plan loaded from URL!' : 'Geteilter Plan aus URL geladen!', 'success');
    } else if (loaded.source === 'migrated') {
      showToast(state.lang === 'en' ? 'Migrated v1 plan to SatisPlaner v2' : 'v1-Plan nach SatisPlaner v2 migriert', 'info');
    }
  });
})(window);
