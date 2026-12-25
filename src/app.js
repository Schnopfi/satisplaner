(function (root) {
  'use strict';

  const STORAGE_KEY = 'satisplaner_v1_state';

  let idCounter = 1;
  function uid() {
    return `n_${Date.now().toString(36)}_${idCounter++}`;
  }

  function createDefaultState() {
    return {
      lang: 'de',
      view: 'power',
      powerType: 'nuclear',
      resultTab: 'resources',
      nodes: {
        nuclear: [
          { id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }
        ],
        fuel: [
          { id: uid(), purity: 'pure', clock: 250, pipe: 'mk2' }
        ],
        coal: [
          { id: uid(), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' },
          { id: uid(), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' }
        ]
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
        expandRaw: false
      }
    };
  }

  const PRESETS = [
    {
      id: 'uranium_1normal',
      apply(state) {
        state.view = 'power';
        state.powerType = 'nuclear';
        state.nodes.nuclear = [{ id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }];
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
          { id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid(), purity: 'impure', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid(), purity: 'impure', miner: 'mk3', clock: 250, belt: 'mk6' },
          { id: uid(), purity: 'impure', miner: 'mk3', clock: 250, belt: 'mk6' }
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
        state.nodes.nuclear = [{ id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }];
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
        state.nodes.nuclear = [{ id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' }];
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
        state.nodes.fuel = [{ id: uid(), purity: 'pure', clock: 250, pipe: 'mk2' }];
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
          { id: uid(), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' },
          { id: uid(), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' }
        ];
        state.options.coalPath = 'coal_std';
        state.options.genClock = 100;
      }
    }
  ];

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.PRESETS = PRESETS;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      return {
        ...def,
        ...parsed,
        nodes: { ...def.nodes, ...(parsed.nodes || {}) },
        options: { ...def.options, ...(parsed.options || {}) }
      };
    } catch {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function buildMarkdownBlueprint(state, result) {
    const t = root.SatisPlaner.i18n[state.lang] || root.SatisPlaner.i18n.de;
    const fmt = root.SatisPlaner.render.fmt;
    const fmtMW = root.SatisPlaner.render.fmtMW;
    const unit = state.powerType === 'fuel' ? 'm³/min' : '/min';
    const lines = [
      `# SatisPlaner Blueprint (${state.powerType.toUpperCase()})`,
      '',
      `- **Eingang:** ${fmt(result.totalInput, 1)} ${unit} ${t.items[result.inputItem] || result.inputItem} (${result.nodeSummary.count} Nodes)`,
      `- **Brutto:** ${fmtMW(result.grossMW)}`,
      `- **Eigenverbrauch:** -${fmtMW(result.selfPowerMW)}`,
      `- **Netto:** ${fmtMW(result.netMW)}`,
      `- **Kraftwerke:** ${result.plants.totalCount}× ${t.buildings[result.plants.building]} (${fmt(result.plants.exactCount, 2)} exakt @ ${state.options.genClock}%)`,
      `- **Wasser (netto):** ${fmt(result.water.net, 1)} m³/min (${result.water.extractorsCount}× Wasserextraktor, ${result.water.pipesMk2}× Mk.2 Pipe)`,
      `- **Gebäude gesamt:** ${result.totalBuildings} | **Power Shards:** ${result.totalShards}`,
      '',
      '## Benötigte Zulieferer / Rohstoffe'
    ];
    for (const [item, val] of Object.entries(result.supplies)) {
      const u = root.SatisPlaner.gameData.FLUIDS.has(item) ? 'm³/min' : '/min';
      lines.push(`- ${t.items[item] || item}: **${fmt(val, 2)} ${u}**`);
    }
    return lines.join('\n');
  }

  let state = loadState();
  let lastResult = null;

  function update() {
    saveState(state);
    lastResult = root.SatisPlaner.calc.calculate(state);
    root.SatisPlaner.render.render(state, lastResult);
  }

  function findNode(id) {
    return (state.nodes[state.powerType] || []).find((n) => n.id === id);
  }

  function bindEvents() {
    // Top nav
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        update();
      });
    });

    document.getElementById('backToPowerBtn').addEventListener('click', () => {
      state.view = 'power';
      update();
    });

    // Language toggle
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        update();
      });
    });

    // Preset selector
    document.getElementById('presetSelect').addEventListener('change', (e) => {
      const preset = PRESETS.find((p) => p.id === e.target.value);
      if (!preset) return;
      preset.apply(state);
      e.target.value = '';
      update();
    });

    // Reset button
    document.getElementById('resetBtn').addEventListener('click', () => {
      state = createDefaultState();
      update();
    });

    // Copy blueprint button
    document.getElementById('copyBlueprintBtn').addEventListener('click', async (e) => {
      if (!lastResult) return;
      const t = root.SatisPlaner.i18n[state.lang] || root.SatisPlaner.i18n.de;
      const md = buildMarkdownBlueprint(state, lastResult);
      try {
        await navigator.clipboard.writeText(md);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = md;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      const btn = e.currentTarget;
      btn.textContent = t.copiedBlueprint;
      setTimeout(() => { btn.textContent = t.copyBlueprint; }, 1600);
    });

    // Power type tabs
    document.querySelectorAll('.type-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.powerType = btn.dataset.type;
        update();
      });
    });

    // Add node button
    document.getElementById('addNodeBtn').addEventListener('click', () => {
      const list = state.nodes[state.powerType];
      if (state.powerType === 'fuel') {
        list.push({ id: uid(), purity: 'normal', clock: 100, pipe: 'mk2' });
      } else if (state.powerType === 'coal') {
        list.push({ id: uid(), purity: 'normal', miner: 'mk2', clock: 100, belt: 'mk3' });
      } else {
        list.push({ id: uid(), purity: 'normal', miner: 'mk3', clock: 250, belt: 'mk6' });
      }
      update();
    });

    // Delegated click & change handlers
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'remove-node') {
        const id = target.dataset.id;
        state.nodes[state.powerType] = state.nodes[state.powerType].filter((n) => n.id !== id);
        update();
      } else if (action === 'dup-node') {
        const node = findNode(target.dataset.id);
        if (node) {
          state.nodes[state.powerType].push({ ...node, id: uid() });
          update();
        }
      } else if (action === 'node-clock-preset') {
        const node = findNode(target.dataset.id);
        if (node) {
          node.clock = Number(target.dataset.value);
          update();
        }
      } else if (action === 'gen-clock-preset') {
        state.options.genClock = Number(target.dataset.value);
        update();
      } else if (action === 'res-tab') {
        state.resultTab = target.dataset.tab;
        update();
      } else if (action === 'apply-compare') {
        try {
          const opts = JSON.parse(target.dataset.opts);
          Object.assign(state.options, opts);
          update();
        } catch {
          // Ignore invalid JSON
        }
      }
    });

    document.addEventListener('change', (e) => {
      const target = e.target;
      if (target.id === 'expandRawToggle') {
        state.options.expandRaw = !!target.checked;
        update();
        return;
      }
      const action = target.dataset.action;
      if (!action) return;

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
        if (node) {
          node.clock = Math.max(1, Math.min(250, Number(target.value) || 100));
          update();
        }
      } else if (action === 'opt') {
        state.options[target.dataset.key] = target.value;
        update();
      } else if (action === 'gen-clock') {
        state.options.genClock = Math.max(1, Math.min(250, Number(target.value) || 100));
        update();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    update();
  });
})(window);
