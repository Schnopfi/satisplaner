(function (root) {
  'use strict';

  // Local UI state for smooth non-destructive search/filtering
  let searchQuery = '';
  let activeCategory = 'all';
  let localPowerChecklistFilter = 'all';
  let localItemChecklistFilter = 'all';
  let boundSearchListener = false;
  let lastLang = 'de';
  let lastT = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmt(val, maxDec) {
    if (!Number.isFinite(val)) return '0';
    const d = maxDec !== undefined ? maxDec : (Math.abs(val) >= 100 ? 1 : 2);
    return val.toLocaleString('de-DE', { maximumFractionDigits: d });
  }

  function fmtInt(val) {
    if (!Number.isFinite(val)) return '0';
    return Math.round(val).toLocaleString('de-DE');
  }

  function fmtMW(mw) {
    if (!Number.isFinite(mw)) return '0 MW';
    if (Math.abs(mw) >= 100000) {
      return `${(mw / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} GW`;
    }
    return `${mw.toLocaleString('de-DE', { maximumFractionDigits: 1 })} MW`;
  }

  function getGD() {
    return root.SatisPlaner.gameData || {};
  }

  function getIR() {
    return root.SatisPlaner.itemRecipes || {};
  }

  function getItemName(itemId, t) {
    if (!itemId) return '';
    if (t && t.items && t.items[itemId]) return t.items[itemId];
    return itemId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function getBuildingName(bId, t) {
    if (!bId) return '';
    if (t && t.buildings && t.buildings[bId]) return t.buildings[bId];
    return bId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function getRecipeName(recipeId, recipeObj, t) {
    if (t && t.recipes && t.recipes[recipeId]) return t.recipes[recipeId];
    if (recipeObj && recipeObj.nameKey && t && t.recipes && t.recipes[recipeObj.nameKey]) {
      return t.recipes[recipeObj.nameKey];
    }
    if (recipeObj && recipeObj.label) return recipeObj.label;
    if (!recipeId) return '';
    const prefix = recipeObj && recipeObj.isAlt ? 'Alt: ' : '';
    return prefix + recipeId.replace(/_std$/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function getBeltPipeInfo(item, rate, logistics) {
    if (!rate || rate <= 1e-9) return null;
    const gd = getGD();
    const maxBelt = (logistics && logistics.maxBelt) || 'mk6';
    const maxPipe = (logistics && logistics.maxPipe) || 'mk2';
    if (typeof gd.calcBeltPipeCount === 'function') {
      return gd.calcBeltPipeCount(item, rate, maxBelt, maxPipe);
    }
    const isFluid = gd.FLUIDS && gd.FLUIDS.has ? gd.FLUIDS.has(item) : false;
    const cap = isFluid
      ? ((gd.PIPES && gd.PIPES[maxPipe] && gd.PIPES[maxPipe].cap) || 600)
      : ((gd.BELTS && gd.BELTS[maxBelt] && gd.BELTS[maxBelt].cap) || 1200);
    const label = isFluid
      ? ((gd.PIPES && gd.PIPES[maxPipe] && gd.PIPES[maxPipe].label) || maxPipe)
      : ((gd.BELTS && gd.BELTS[maxBelt] && gd.BELTS[maxBelt].label) || maxBelt);
    return { count: Math.ceil(rate / cap - 1e-9), cap, label, isFluid };
  }

  function renderBeltPipeBadge(item, rate, logistics) {
    const info = getBeltPipeInfo(item, rate, logistics);
    if (!info || info.count <= 0) return '<span class="text-muted">—</span>';
    const cls = info.isFluid ? 'bp-pill fluid' : 'bp-pill belt';
    const icon = info.isFluid ? '💧' : '▣';
    return `<span class="${cls}" title="${esc(info.label)} (${info.cap}${info.isFluid ? ' m³/min' : '/min'})">${icon} ${info.count}× ${esc(info.label.replace(' Pipe', ''))}</span>`;
  }

  function getMapLimitInfo(item, rate, resourceMapUsage) {
    if (resourceMapUsage && resourceMapUsage[item]) {
      const entry = resourceMapUsage[item];
      const pct = Number.isFinite(entry.percent) ? entry.percent : (entry.limit > 0 ? (entry.rate / entry.limit) * 100 : 0);
      return { rate: entry.rate, limit: entry.limit, percent: pct };
    }
    const gd = getGD();
    const limit = gd.WORLD_RESOURCE_LIMITS && gd.WORLD_RESOURCE_LIMITS[item];
    if (!limit || !Number.isFinite(limit) || limit <= 0) return null;
    return { rate, limit, percent: (rate / limit) * 100 };
  }

  function renderMapLimitBar(item, rate, resourceMapUsage, t) {
    const info = getMapLimitInfo(item, rate, resourceMapUsage);
    if (!info) return '<span class="text-muted">—</span>';
    const pct = Math.max(0, info.percent);
    const width = Math.min(100, pct);
    let level = 'ok';
    if (pct > 100) level = 'danger';
    else if (pct >= 75) level = 'warn';
    const overTag = pct > 100 ? ` <span class="map-over-tag">${esc(t.mapLimitOver)}</span>` : '';
    return `
      <div class="map-limit-cell">
        <div class="map-limit-meta">
          <span class="map-limit-label ${level}">${fmt(pct, 1)}%</span>
          <span class="text-muted" style="font-size: 10px;">/ ${fmtInt(info.limit)}</span>
          ${overTag}
        </div>
        <div class="map-limit-track">
          <div class="map-limit-fill ${level}" style="width: ${width.toFixed(1)}%;"></div>
        </div>
      </div>
    `;
  }

  function renderLogisticsControls(state, t) {
    const gd = getGD();
    const logi = state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' };
    const belts = gd.BELTS || {};
    const pipes = gd.PIPES || {};
    return `
      <div class="controls-section">
        <div class="controls-section-title">${esc(t.logisticsHeading)}</div>
        <div class="node-grid">
          <div class="field">
            <label>${esc(t.maxBeltLabel)}</label>
            <select data-action="logistics-belt">
              ${Object.entries(belts).map(([k, v]) =>
                `<option value="${esc(k)}" ${logi.maxBelt === k ? 'selected' : ''}>${esc(v.label)} (${v.cap}/min)</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label>${esc(t.maxPipeLabel)}</label>
            <select data-action="logistics-pipe">
              ${Object.entries(pipes).map(([k, v]) =>
                `<option value="${esc(k)}" ${logi.maxPipe === k ? 'selected' : ''}>${esc(v.label)} (${v.cap} m³)</option>`
              ).join('')}
            </select>
          </div>
        </div>
      </div>
    `;
  }

  function renderClockModeControls(opts, scope, t) {
    const mode = opts.clockMode || 'standard';
    const customClock = Math.max(1, Math.min(250, Number(opts.customClock) || 100));
    const modeAction = scope === 'items' ? 'item-clock-mode' : 'clock-mode';
    const sliderAction = scope === 'items' ? 'item-custom-clock' : 'custom-clock';
    const presetAction = scope === 'items' ? 'item-custom-clock-preset' : 'custom-clock-preset';

    const hintMap = {
      standard: t.clockModeHintStandard,
      custom: t.clockModeHintCustom,
      optimal_balanced: t.clockModeHintBalanced,
      optimal_compact: t.clockModeHintCompact
    };

    const customPresets = [50, 100, 150, 200, 250].map((c) =>
      `<button type="button" class="chip-btn ${Math.round(customClock) === c ? 'active' : ''}" data-action="${presetAction}" data-value="${c}">${c}%</button>`
    ).join('');

    return `
      <div class="controls-section">
        <div class="field">
          <label>${esc(t.clockModeLabel)}</label>
          <select data-action="${modeAction}">
            <option value="standard" ${mode === 'standard' ? 'selected' : ''}>${esc(t.clockStandard)}</option>
            <option value="optimal_balanced" ${mode === 'optimal_balanced' ? 'selected' : ''}>${esc(t.clockOptimalBalanced)}</option>
            <option value="optimal_compact" ${mode === 'optimal_compact' ? 'selected' : ''}>${esc(t.clockOptimalCompact)}</option>
            <option value="custom" ${mode === 'custom' ? 'selected' : ''}>${esc(t.clockCustom)}</option>
          </select>
          <div class="hint-note" style="margin-top: 4px;">${esc(hintMap[mode] || t.clockModeHintStandard)}</div>
        </div>
        ${mode === 'custom' ? `
          <div class="field" style="margin-top: 8px;">
            <label>${esc(t.clockCustomLabel)} (${fmt(customClock, 0)}%)</label>
            <div class="clock-row">
              <input type="range" min="1" max="250" step="1" value="${customClock}" data-action="${sliderAction}" />
              <input type="number" min="1" max="250" step="1" value="${customClock}" data-action="${sliderAction}" />
            </div>
            <div class="clock-presets">${customPresets}</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderCostsTab(constructionCosts, t) {
    const entries = Object.entries(constructionCosts || {})
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
      return `<div class="empty-state">${esc(t.costsEmpty)}</div>`;
    }

    const totalParts = entries.reduce((acc, [, v]) => acc + Math.ceil(v), 0);

    return `
      <div class="costs-summary">
        <div>
          <h3 style="margin: 0; font-family: var(--font-display); font-size: 14px;">${esc(t.costsHeading)}</h3>
          <div class="text-muted" style="font-size: 11.5px;">${esc(t.costsSub)}</div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <span class="badge raw">${entries.length} ${esc(t.costsTotalItems)}</span>
          <span class="badge intermediate">${fmtInt(totalParts)} ${esc(t.costsTotalParts)}</span>
        </div>
      </div>

      <div class="costs-grid">
        ${entries.map(([item, count]) => `
          <div class="cost-card">
            <div class="cost-card-info">
              <div class="cost-card-item" title="${esc(getItemName(item, t))}">${esc(getItemName(item, t))}</div>
              <div class="cost-card-sub">${esc(t.colCount)}</div>
            </div>
            <div class="cost-card-qty">${fmtInt(Math.ceil(count))}×</div>
          </div>
        `).join('')}
      </div>

      <div class="table-wrap" style="margin-top: 14px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>${esc(t.colItem)}</th>
              <th class="num-col">${esc(t.colCount)}</th>
            </tr>
          </thead>
          <tbody>
            ${entries.map(([item, count]) => `
              <tr>
                <td><strong>${esc(getItemName(item, t))}</strong></td>
                <td class="num-col">${fmtInt(Math.ceil(count))}×</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function getChecklistFilter(state, scope) {
    if (scope === 'items') {
      return (state.itemPlanner && state.itemPlanner.checklistFilter) || localItemChecklistFilter || 'all';
    }
    return state.checklistFilter || localPowerChecklistFilter || 'all';
  }

  function setLocalChecklistFilter(scope, filter) {
    if (scope === 'items') localItemChecklistFilter = filter;
    else localPowerChecklistFilter = filter;
  }

  function renderChecklistTab(state, graphModel, scope, t) {
    const checklist = state.checklist || {};
    const allNodes = (graphModel && Array.isArray(graphModel.nodes) ? graphModel.nodes : [])
      .filter((n) => n && n.kind !== 'target' && (n.totalCount > 0 || n.exactCount > 1e-9 || n.kind === 'sink'));

    if (!allNodes.length) {
      return `<div class="empty-state">${esc(t.checklistEmpty)}</div>`;
    }

    const doneCount = allNodes.filter((n) => !!checklist[n.id]).length;
    const totalCount = allNodes.length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    const filter = getChecklistFilter(state, scope);

    const visibleNodes = allNodes.filter((n) => {
      const checked = !!checklist[n.id];
      if (filter === 'open') return !checked;
      if (filter === 'done') return checked;
      return true;
    });

    const progressText = t.checklistProgress
      .replace('{done}', doneCount)
      .replace('{total}', totalCount)
      .replace('{pct}', pct);

    const filters = [
      { id: 'all', label: `${t.filterAll} (${totalCount})` },
      { id: 'open', label: `${t.filterOpen} (${totalCount - doneCount})` },
      { id: 'done', label: `${t.filterDone} (${doneCount})` }
    ];

    return `
      <div class="checklist-header">
        <div class="checklist-progress">
          <div class="checklist-progress-meta">
            <span>${esc(t.checklistHeading)}</span>
            <span class="mono ${pct === 100 ? 'text-pos' : ''}">${esc(progressText)}</span>
          </div>
          <div class="checklist-progress-track">
            <div class="checklist-progress-fill" style="width: ${pct}%;"></div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <div class="checklist-filters">
            ${filters.map((f) =>
              `<button type="button" class="filter-pill ${filter === f.id ? 'active' : ''}" data-action="checklist-filter" data-scope="${esc(scope)}" data-filter="${esc(f.id)}">${esc(f.label)}</button>`
            ).join('')}
          </div>
          <button type="button" class="btn btn-sm btn-danger" data-action="checklist-reset" data-scope="${esc(scope)}" data-graph-id="${esc((graphModel && graphModel.graphId) || '')}">${esc(t.checklistReset)}</button>
        </div>
      </div>

      ${!visibleNodes.length ? `<div class="empty-state">${esc(t.checklistEmpty)}</div>` : `
        <div class="checklist-list">
          ${visibleNodes.map((n) => {
            const checked = !!checklist[n.id];
            const bLabel = getBuildingName(n.building, t);
            const title = (t.recipes && t.recipes[n.title]) || (t.items && t.items[n.title]) || (t.buildings && t.buildings[n.title]) || (n.title ? n.title.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : bLabel);
            const rawSub = n.subtitle && n.subtitle !== n.title && n.subtitle !== title ? n.subtitle : '';
            const subtitle = rawSub
              ? ((t.recipes && t.recipes[rawSub]) || (t.items && t.items[rawSub]) || (t.buildings && t.buildings[rawSub]) || rawSub.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
              : bLabel;
            const hasOverride = state.overrides && state.overrides[n.id];
            const absMW = Math.abs(Number(n.powerMW) || 0);
            const powerVal = n.isGenerator ? `+${fmtMW(absMW)}` : `-${fmtMW(absMW)}`;
            return `
              <label class="checklist-row ${checked ? 'is-checked' : ''}">
                <input type="checkbox" class="checklist-checkbox" ${checked ? 'checked' : ''} data-action="checklist-toggle" data-id="${esc(n.id)}" />
                <div class="checklist-content">
                  <div class="checklist-title">
                    <span class="mono text-warn">${n.totalCount || 0}×</span>
                    ${esc(bLabel)} <span class="text-muted">— ${esc(title)}</span>
                    ${hasOverride ? `<span class="badge override" style="margin-left:6px;">${esc(t.graphOverride)}</span>` : ''}
                    ${checked ? `<span class="badge byproduct" style="margin-left:6px;">✓ ${esc(t.checklistStepDone)}</span>` : ''}
                  </div>
                  <div class="checklist-sub">
                    ${esc(subtitle)}${n.clockSummary ? ` • ${esc(n.clockSummary)}` : ''}${n.shards > 0 ? ` • ${n.shards} Shards` : ''}${n.somersloops > 0 ? ` • ${n.somersloops} Loops` : ''}
                  </div>
                </div>
                <div class="checklist-stats ${n.isGenerator ? 'text-pos' : 'text-neg'}">${esc(powerVal)}</div>
              </label>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function mountGraph(containerEl, graphModel, state, t) {
    if (!containerEl) return;
    if (!graphModel || !Array.isArray(graphModel.nodes) || !graphModel.nodes.length) {
      containerEl.innerHTML = `<div class="empty-state">${esc(t.itemGraphEmpty || t.noNodes)}</div>`;
      return;
    }
    const gc = root.SatisPlaner.graphCanvas;
    if (gc && typeof gc.mount === 'function') {
      const actions = root.SatisPlaner.appActions || {};
      const graphId = graphModel.graphId || 'graph';
      gc.mount(containerEl, graphModel, {
        lang: state.lang,
        t,
        logistics: state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' },
        positions: (state.positions && state.positions[graphId]) || {},
        checklist: state.checklist || {},
        overrides: state.overrides || {},
        onPositionChange: actions.onPositionChange,
        onResetLayout: actions.onResetLayout,
        onOverrideChange: actions.onOverrideChange,
        onToggleCheck: actions.onToggleCheck
      });
    } else {
      containerEl.innerHTML = `<div class="empty-state">Graph canvas unavailable.</div>`;
    }
  }

  // Expose shared helpers for render.js (zero circular deps!)
  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.uiHelpers = {
    esc,
    fmt,
    fmtInt,
    fmtMW,
    getItemName,
    getBuildingName,
    getRecipeName,
    getBeltPipeInfo,
    renderBeltPipeBadge,
    getMapLimitInfo,
    renderMapLimitBar,
    renderLogisticsControls,
    renderClockModeControls,
    renderCostsTab,
    renderChecklistTab,
    setLocalChecklistFilter,
    mountGraph
  };

  // --- Phase 2 Item Planner Implementation ---

  function getProducibleItems() {
    const ir = getIR();
    const itemsMap = ir.ITEMS || {};
    const byOut = ir.RECIPES_BY_OUTPUT || {};
    const list = [];
    for (const [id, rList] of Object.entries(byOut)) {
      if (!Array.isArray(rList) || !rList.length) continue;
      const meta = itemsMap[id] || { id, category: 'other' };
      list.push({
        id,
        category: meta.category || 'other',
        isFluid: !!meta.isFluid,
        sinkPoints: meta.sinkPoints || 0
      });
    }
    return list;
  }

  function groupItemsByCategory(items, t) {
    const order = ['space_elevator', 'quantum', 'advanced', 'electronics', 'part', 'aluminum', 'oil', 'nuclear', 'ingot', 'fluid', 'raw', 'other'];
    const groups = {};
    for (const item of items) {
      const cat = item.category || 'other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    }
    for (const cat of Object.keys(groups)) {
      groups[cat].sort((a, b) => getItemName(a.id, t).localeCompare(getItemName(b.id, t), lastLang === 'en' ? 'en' : 'de'));
    }
    return order
      .filter((c) => groups[c] && groups[c].length)
      .concat(Object.keys(groups).filter((c) => !order.includes(c)))
      .map((cat) => ({
        cat,
        label: (t.itemCategories && t.itemCategories[cat]) || cat,
        items: groups[cat]
      }));
  }

  function renderQuickResults(t) {
    const el = document.getElementById('itemQuickResults');
    if (!el) return;
    const q = searchQuery.trim().toLowerCase();
    const all = getProducibleItems();
    const filtered = all.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!q) return true;
      const name = getItemName(item.id, t).toLowerCase();
      return name.includes(q) || item.id.toLowerCase().includes(q);
    });

    filtered.sort((a, b) => getItemName(a.id, t).localeCompare(getItemName(b.id, t), lastLang === 'en' ? 'en' : 'de'));
    const limit = q ? 18 : 8;
    const shown = filtered.slice(0, limit);

    if (!shown.length) {
      el.innerHTML = `<div class="text-muted" style="font-size: 11px; padding: 6px 2px;">—</div>`;
      return;
    }

    el.innerHTML = shown.map((item) => `
      <button type="button" class="chip-btn" data-action="item-target-add" data-item="${esc(item.id)}" title="${esc(getItemName(item.id, t))}">
        + ${esc(getItemName(item.id, t))}
      </button>
    `).join('') + (filtered.length > shown.length ? `<span class="text-muted" style="font-size: 10px; align-self: center;">+${filtered.length - shown.length}</span>` : '');
  }

  function ensureLocalListeners() {
    if (boundSearchListener) return;
    boundSearchListener = true;
    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'itemQuickSearch') {
        searchQuery = e.target.value || '';
        if (lastT) renderQuickResults(lastT);
      }
    });
    document.addEventListener('click', (e) => {
      const catBtn = e.target.closest('[data-action="item-category-filter"]');
      if (catBtn) {
        activeCategory = catBtn.dataset.category || 'all';
        document.querySelectorAll('[data-action="item-category-filter"]').forEach((b) => {
          b.classList.toggle('active', b.dataset.category === activeCategory);
        });
        if (lastT) renderQuickResults(lastT);
      }
    });
  }

  function formatRecipeSummary(recipe, t) {
    if (!recipe) return '';
    const ins = Object.entries(recipe.inputs || {}).map(([k, v]) => `${fmt(v, 1)} ${getItemName(k, t)}`).join(' + ');
    const outs = Object.entries(recipe.outputs || {}).map(([k, v]) => `${fmt(v, 1)} ${getItemName(k, t)}`).join(' + ');
    return `${getBuildingName(recipe.building, t)} (${fmt(recipe.power || 0, 0)} MW) • ${ins} → ${outs}`;
  }

  function renderPresetsPanel(t) {
    const ir = getIR();
    const presets = ir.ITEM_PRESETS || [];
    if (!presets.length) return '';
    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${esc(t.itemPresetsHeading)}</h2>
        </div>
        <div class="panel-body">
          <div class="ip-preset-grid">
            ${presets.map((p) => {
              const label = (t.itemPresets && t.itemPresets[p.id]) ||
                (lastLang === 'en' ? (p.labelEn || p.label || p.id) : (p.labelDe || p.label || p.id));
              const sub = Array.isArray(p.targets) ? p.targets.map((tg) => `${tg.rate}/min ${getItemName(tg.item, t)}`).join(' + ') : '';
              return `
                <button type="button" class="ip-preset-btn" data-action="item-preset" data-preset-id="${esc(p.id)}" title="${esc(sub || label)}">
                  ${esc(label)}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderTargetsPanel(state, t) {
    const ip = state.itemPlanner || {};
    const targets = Array.isArray(ip.targets) ? ip.targets : [];
    const producible = getProducibleItems();
    const groups = groupItemsByCategory(producible, t);
    const categories = ['all', ...groups.map((g) => g.cat)];

    const optionsHtml = (selectedItem) => groups.map((g) => `
      <optgroup label="${esc(g.label)}">
        ${g.items.map((it) =>
          `<option value="${esc(it.id)}" ${it.id === selectedItem ? 'selected' : ''}>${esc(getItemName(it.id, t))}</option>`
        ).join('')}
      </optgroup>
    `).join('');

    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${esc(t.itemTargetsHeading)}</h2>
          <button type="button" class="btn btn-sm btn-primary" data-action="item-target-add">${esc(t.itemAddTarget)}</button>
        </div>
        <div class="panel-body">
          <div style="margin-bottom: 10px;">
            <input type="search" id="itemQuickSearch" class="ip-search" value="${esc(searchQuery)}" placeholder="${esc(t.itemSearchPlaceholder)}" autocomplete="off" />
            <div class="clock-presets" style="margin-bottom: 8px;">
              ${categories.slice(0, 9).map((c) => `
                <button type="button" class="chip-btn ${activeCategory === c ? 'active' : ''}" data-action="item-category-filter" data-category="${esc(c)}">${esc((t.itemCategories && t.itemCategories[c]) || c)}</button>
              `).join('')}
            </div>
            <div id="itemQuickResults" class="clock-presets"></div>
          </div>

          <div class="ip-target-list">
            ${!targets.length ? `<div class="empty-state">${esc(t.itemNoTargets)}</div>` : targets.map((tg, idx) => `
              <div class="ip-target-card">
                <div class="node-card-head">
                  <div class="node-title">
                    <span class="mono text-warn">#${idx + 1}</span>
                    <span>${esc(getItemName(tg.item, t))}</span>
                  </div>
                  <div class="node-actions">
                    <button type="button" class="btn btn-sm" title="${esc(t.duplicate)}" data-action="item-target-dup" data-id="${esc(tg.id)}">⧉</button>
                    <button type="button" class="btn btn-sm btn-danger" title="${esc(t.remove)}" data-action="item-target-remove" data-id="${esc(tg.id)}">✕</button>
                  </div>
                </div>
                <div class="ip-target-row">
                  <select data-action="item-target-item" data-id="${esc(tg.id)}" aria-label="${esc(t.colItem)}">
                    ${optionsHtml(tg.item)}
                  </select>
                  <input type="number" min="0" max="100000" step="any" value="${esc(tg.rate)}" data-action="item-target-rate" data-id="${esc(tg.id)}" aria-label="${esc(t.itemRateLabel)}" />
                  <span class="text-muted mono" style="font-size: 11px;">/min</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderAltRecipesPanel(state, itemResult, t) {
    const ir = getIR();
    const byOut = ir.RECIPES_BY_OUTPUT || {};
    const recipes = ir.RECIPES || {};
    const selectedRecipes = (state.itemPlanner && state.itemPlanner.selectedRecipes) || {};
    const hasAnySelection = Object.keys(selectedRecipes).length > 0;

    const activeRecipes = (itemResult && itemResult.activeRecipes) || {};
    const availableRecipes = (itemResult && itemResult.availableRecipes) || {};
    const defaultRecipes = ir.DEFAULT_RECIPES || {};

    // Collect items actively produced in the current solution that have > 1 recipe choice
    const activeItemSet = new Set();
    for (const [itemId, rList] of Object.entries(availableRecipes)) {
      if (Array.isArray(rList) && rList.length > 1) activeItemSet.add(itemId);
    }
    const steps = (itemResult && Array.isArray(itemResult.steps)) ? itemResult.steps : [];
    for (const step of steps) {
      if (step.outputItem && byOut[step.outputItem] && byOut[step.outputItem].length > 1) {
        activeItemSet.add(step.outputItem);
      }
      if (step.outputs) {
        for (const outItem of Object.keys(step.outputs)) {
          if (byOut[outItem] && byOut[outItem].length > 1) activeItemSet.add(outItem);
        }
      }
    }
    for (const itemId of Object.keys(selectedRecipes)) {
      if (byOut[itemId] && byOut[itemId].length > 1) activeItemSet.add(itemId);
    }

    const activeItems = Array.from(activeItemSet).sort((a, b) =>
      getItemName(a, t).localeCompare(getItemName(b, t), lastLang === 'en' ? 'en' : 'de')
    );

    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${esc(t.itemAltRecipesHeading)}</h2>
          ${hasAnySelection ? `<button type="button" class="btn btn-sm" data-action="item-recipe-reset">${esc(t.itemAltRecipesReset)}</button>` : ''}
        </div>
        <div class="panel-body">
          <div class="hint-note" style="margin-top: 0; margin-bottom: 10px;">${esc(t.itemAltRecipesHint)}</div>
          ${!activeItems.length ? `<div class="empty-state" style="padding: 16px; font-size: 12px;">${esc(t.itemNoAltChoices)}</div>` : `
            <div class="ip-alt-list">
              ${activeItems.map((itemId) => {
                const options = byOut[itemId] || availableRecipes[itemId] || [];
                const activeRecipeId = selectedRecipes[itemId] || activeRecipes[itemId] || defaultRecipes[itemId] || options[0];
                const activeRecipe = recipes[activeRecipeId];
                const isAlt = !!(activeRecipe && activeRecipe.isAlt);
                return `
                  <div class="ip-alt-card ${isAlt ? 'is-alt' : ''}">
                    <div class="ip-alt-head">
                      <span>${esc(getItemName(itemId, t))}</span>
                      <span class="badge ${isAlt ? 'alt' : 'raw'}">${esc(isAlt ? t.itemAltBadge : t.itemStdBadge)}</span>
                    </div>
                    <select class="ip-alt-select" data-action="item-recipe-select" data-item="${esc(itemId)}">
                      ${options.map((rid) => {
                        const r = recipes[rid];
                        const label = getRecipeName(rid, r, t);
                        return `<option value="${esc(rid)}" ${rid === activeRecipeId ? 'selected' : ''}>${esc(label)}</option>`;
                      }).join('')}
                    </select>
                    ${activeRecipe ? `<div class="mono text-muted" style="font-size: 10.5px;">${esc(formatRecipeSummary(activeRecipe, t))}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }

  function renderPowerGridBanner(itemResult, powerResult, t) {
    const demand = (itemResult && Number(itemResult.totalPowerMW)) || 0;
    const peak = (itemResult && Number(itemResult.peakPowerMW)) || demand;
    const supply = (powerResult && Number(powerResult.netMW)) || 0;
    const balance = supply - demand;
    const isSurplus = balance >= 0.05;
    const isDeficit = balance < -0.05;
    const stateCls = isDeficit ? 'deficit' : (isSurplus ? 'surplus' : 'balanced');
    const usagePct = supply > 0 ? (demand / supply) * 100 : (demand > 0 ? 100 : 0);

    const statusText = isDeficit
      ? t.gridDeficit.replace('{mw}', fmtMW(balance))
      : (isSurplus ? t.gridSurplus.replace('{mw}', fmtMW(balance)) : t.gridBalanced);

    return `
      <div class="power-link-banner ${stateCls}">
        <div class="power-link-top">
          <div class="power-link-title">
            <span>⚡</span>
            <span>${esc(t.gridLinkTitle)}</span>
            <span class="badge ${isDeficit ? 'waste' : (isSurplus ? 'byproduct' : 'fluid')}">${esc(statusText)}</span>
          </div>
          <button type="button" class="btn btn-sm" data-action="item-jump-power">${esc(t.gridOpenPower)}</button>
        </div>
        <div class="power-link-metrics">
          <span>${esc(t.gridFactoryDemand)}: <strong class="text-warn">${esc(fmtMW(demand))}</strong>${peak > demand + 0.1 ? ` <span class="text-muted">(${esc(t.gridPeakNote.replace('{mw}', fmtMW(peak)))})</span>` : ''}</span>
          <span>${esc(t.gridPowerOutput)}: <strong class="text-pos">${esc(fmtMW(supply))}</strong></span>
          <span class="text-muted">${esc(t.gridLoadLabel)}: ${fmt(usagePct, 1)}%</span>
        </div>
        <div class="power-link-track">
          <div class="power-link-fill" style="width: ${Math.min(100, usagePct).toFixed(1)}%;"></div>
        </div>
      </div>
    `;
  }

  function renderItemKpis(itemResult, t) {
    const avgMW = (itemResult && itemResult.totalPowerMW) || 0;
    const peakMW = (itemResult && itemResult.peakPowerMW) || avgMW;
    const totalBuildings = (itemResult && itemResult.totalBuildings) || 0;
    const totalShards = (itemResult && itemResult.totalShards) || 0;
    const totalLoops = (itemResult && itemResult.totalSomersloops) || 0;
    const sinkPts = (itemResult && itemResult.sinkPointsPerMin) || 0;
    const batteries = peakMW > avgMW + 0.1 ? Math.ceil((peakMW - avgMW) / 100) : 0;

    let peakRes = null;
    const mapUsage = (itemResult && itemResult.resourceMapUsage) || {};
    for (const [item, info] of Object.entries(mapUsage)) {
      if (!peakRes || (info.percent || 0) > peakRes.percent) {
        peakRes = { item, percent: info.percent || 0, rate: info.rate || 0, limit: info.limit || 0 };
      }
    }
    const peakClass = !peakRes ? 'cyan' : (peakRes.percent > 100 ? 'red' : (peakRes.percent >= 75 ? 'gold' : 'green'));

    return `
      <div class="kpi-grid">
        <div class="kpi-card gold">
          <div class="kpi-label">${esc(t.itemKpiPower)}</div>
          <div class="kpi-value">${esc(fmtMW(avgMW))}</div>
          <div class="kpi-sub">
            ${esc(t.peakMW)}: <strong class="mono">${esc(fmtMW(peakMW))}</strong>
            ${batteries > 0 ? ` • ${esc(t.batteriesLabel)}: ${batteries}×` : ''}
          </div>
        </div>
        <div class="kpi-card orange">
          <div class="kpi-label">${esc(t.itemKpiBuildings)}</div>
          <div class="kpi-value">${fmtInt(totalBuildings)}×</div>
          <div class="kpi-sub">
            ${fmtInt(totalShards)} Shards${totalLoops > 0 ? ` • <span class="text-purple">${fmtInt(totalLoops)} ${esc(t.somersloopsLabel)}</span>` : ''}
          </div>
        </div>
        <div class="kpi-card ${peakClass}">
          <div class="kpi-label">${esc(t.itemKpiMapPeak)}</div>
          <div class="kpi-value">${peakRes ? `${fmt(peakRes.percent, 1)}%` : '0%'}</div>
          <div class="kpi-sub">${peakRes ? `${esc(getItemName(peakRes.item, t))} (${fmt(peakRes.rate, 0)} / ${fmtInt(peakRes.limit)})` : '—'}</div>
        </div>
        <div class="kpi-card cyan">
          <div class="kpi-label">${esc(t.itemKpiSink)}</div>
          <div class="kpi-value">${fmtInt(sinkPts)}</div>
          <div class="kpi-sub">${esc(t.sinkPointsLabel)}</div>
        </div>
      </div>
    `;
  }

  function renderItemResourcesTab(state, itemResult, t) {
    const logistics = state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' };
    const gd = getGD();
    const rawEntries = Object.entries((itemResult && itemResult.rawResources) || {})
      .filter(([, r]) => r > 1e-9)
      .sort((a, b) => b[1] - a[1]);
    const mapUsage = (itemResult && itemResult.resourceMapUsage) || {};
    const interEntries = Object.entries((itemResult && itemResult.intermediates) || {})
      .filter(([, r]) => r > 1e-9)
      .sort((a, b) => b[1] - a[1]);
    const bpEntries = Object.entries((itemResult && itemResult.byproducts) || {})
      .filter(([, r]) => r > 1e-9)
      .sort((a, b) => b[1] - a[1]);

    if (!rawEntries.length && !interEntries.length && !bpEntries.length) {
      return `<div class="empty-state">${esc(t.itemNoTargets)}</div>`;
    }

    return `
      ${itemResult && (itemResult.cycleDetected || itemResult.hasCycle) ? `<div class="info-box waste" style="margin-bottom: 14px; font-size: 12px;">${esc(t.itemCycleWarning)}</div>` : ''}

      <h3 class="section-heading" style="margin-bottom: 10px;">${esc(t.itemRawResourcesHeading)}</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${esc(t.colItem)}</th>
              <th class="num-col">${esc(t.colRate)}</th>
              <th>${esc(t.colLogistics)}</th>
              <th style="min-width: 190px;">${esc(t.colMapLimit)}</th>
            </tr>
          </thead>
          <tbody>
            ${rawEntries.map(([item, rate]) => {
              const isFluid = gd.FLUIDS && gd.FLUIDS.has && gd.FLUIDS.has(item);
              return `
                <tr>
                  <td><strong>${esc(getItemName(item, t))}</strong></td>
                  <td class="num-col">${fmt(rate, 2)} ${isFluid ? 'm³/min' : '/min'}</td>
                  <td>${renderBeltPipeBadge(item, rate, logistics)}</td>
                  <td>${renderMapLimitBar(item, rate, mapUsage, t)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      ${interEntries.length ? `
        <div class="section-subtitle">${esc(t.itemIntermediatesHeading)}</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${esc(t.colItem)}</th>
                <th class="num-col">${esc(t.colRate)}</th>
                <th>${esc(t.colLogistics)}</th>
              </tr>
            </thead>
            <tbody>
              ${interEntries.map(([item, rate]) => {
                const isFluid = gd.FLUIDS && gd.FLUIDS.has && gd.FLUIDS.has(item);
                return `
                  <tr>
                    <td>${esc(getItemName(item, t))}</td>
                    <td class="num-col">${fmt(rate, 2)} ${isFluid ? 'm³/min' : '/min'}</td>
                    <td>${renderBeltPipeBadge(item, rate, logistics)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${bpEntries.length ? `
        <div class="info-box bonus" style="margin-top: 16px;">
          <h3>♻ ${esc(t.itemByproductsHeading)}</h3>
          ${bpEntries.map(([item, rate]) => {
            const isFluid = gd.FLUIDS && gd.FLUIDS.has && gd.FLUIDS.has(item);
            return `<div class="stat-row"><span>${esc(getItemName(item, t))}</span><strong class="mono text-pos">${fmt(rate, 2)} ${isFluid ? 'm³/min' : '/min'}</strong></div>`;
          }).join('')}
        </div>
      ` : ''}
    `;
  }

  function renderItemMachinesTab(state, itemResult, t) {
    const logistics = state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' };
    const steps = (itemResult && Array.isArray(itemResult.steps)) ? itemResult.steps : [];
    const overrides = state.overrides || {};
    const ir = getIR();
    const recipes = ir.RECIPES || {};

    if (!steps.length) {
      return `<div class="empty-state">${esc(t.itemNoTargets)}</div>`;
    }

    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${esc(t.colBuilding)}</th>
              <th class="num-col">${esc(t.colCount)}</th>
              <th>${esc(t.colClock)}</th>
              <th>${esc(t.colLogistics)}</th>
              <th class="num-col">${esc(t.colPeakPower)}</th>
              <th class="num-col">${esc(t.colShards)}</th>
              <th class="num-col">${esc(t.colSomersloops)}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${steps.map((s) => {
              const bLabel = getBuildingName(s.building, t);
              const rObj = recipes[s.recipeId];
              const stepTitle = s.recipeId ? getRecipeName(s.recipeId, rObj, t) : getItemName(s.item || s.id, t);
              const outEntry = Object.entries(s.outputs || {})[0];
              const avgMW = s.powerMW !== undefined ? s.powerMW : (s.totalPower || 0);
              const peakMW = s.peakPowerMW !== undefined ? s.peakPowerMW : (s.peakPower !== undefined ? s.peakPower : avgMW);
              const isOverridden = !!(s.hasOverride || overrides[s.id]);
              const clockSummary = s.clockSummary || `${s.totalCount || 0}× @ ${fmt(s.clockPercent || 100, 1)}%`;
              const totalLoops = s.totalSomersloops !== undefined ? s.totalSomersloops : (s.somersloops || 0);
              return `
                <tr class="${isOverridden ? 'row-override' : ''}">
                  <td>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <strong>${esc(bLabel)}</strong>
                      ${rObj && rObj.isAlt ? `<span class="badge alt">${esc(t.itemAltBadge)}</span>` : ''}
                      ${isOverridden ? `<span class="badge override">${esc(t.graphOverride)}</span>` : ''}
                    </div>
                    <div class="text-muted" style="font-size: 11px;">${esc(stepTitle)}</div>
                  </td>
                  <td class="num-col">${s.totalCount || 0}× <span class="text-muted">(${fmt(s.exactCount || 0, 2)})</span></td>
                  <td class="mono" style="font-size: 12px;">${esc(clockSummary)}</td>
                  <td>${outEntry ? renderBeltPipeBadge(outEntry[0], outEntry[1], logistics) : '<span class="text-muted">—</span>'}</td>
                  <td class="num-col text-neg">
                    -${fmt(avgMW, 1)}
                    ${peakMW > avgMW + 0.1 ? `<div class="text-muted" style="font-size:10px;">Peak -${fmt(peakMW, 1)}</div>` : ''}
                  </td>
                  <td class="num-col">${s.shards || 0}</td>
                  <td class="num-col ${totalLoops > 0 ? 'text-purple' : 'text-muted'}" ${s.somersloops > 0 ? `title="${s.somersloops}/${s.maxSomersloops || 0} per machine"` : ''}>${totalLoops}</td>
                  <td class="num-col">
                    ${isOverridden ? `<button type="button" class="btn btn-sm btn-danger" title="${esc(t.graphResetOverride)}" data-action="reset-override" data-id="${esc(s.id)}">↺</button>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function render(state, itemResult, powerResult) {
    const container = document.getElementById('itemPlannerView');
    if (!container) return;

    const t = root.SatisPlaner.i18n[state.lang] || root.SatisPlaner.i18n.de;
    lastLang = state.lang;
    lastT = t;
    ensureLocalListeners();

    const ip = state.itemPlanner || { targets: [], selectedRecipes: {}, clockMode: 'optimal_balanced', customClock: 100, resultTab: 'graph' };
    const activeTab = ip.resultTab || 'graph';

    const tabs = [
      { id: 'graph', label: t.tabGraph },
      { id: 'resources', label: t.tabResources },
      { id: 'machines', label: t.tabMachines },
      { id: 'costs', label: t.tabCosts },
      { id: 'checklist', label: t.tabChecklist }
    ];

    let tabBody = '';
    if (activeTab === 'graph') {
      tabBody = `<div id="itemGraphContainer" class="graph-mount"></div>`;
    } else if (activeTab === 'resources') {
      tabBody = renderItemResourcesTab(state, itemResult, t);
    } else if (activeTab === 'machines') {
      tabBody = renderItemMachinesTab(state, itemResult, t);
    } else if (activeTab === 'costs') {
      tabBody = renderCostsTab(itemResult && itemResult.constructionCosts, t);
    } else if (activeTab === 'checklist') {
      tabBody = renderChecklistTab(state, itemResult && itemResult.graphModel, 'items', t);
    }

    container.innerHTML = `
      <div class="workspace-grid">
        <aside>
          ${renderPresetsPanel(t)}
          ${renderTargetsPanel(state, t)}
          <div class="panel">
            <div class="panel-header">
              <h2>${esc(t.clockModeLabel)} &amp; ${esc(t.logisticsHeading)}</h2>
            </div>
            <div class="panel-body">
              ${renderClockModeControls(ip, 'items', t)}
              ${renderLogisticsControls(state, t)}
            </div>
          </div>
          ${renderAltRecipesPanel(state, itemResult, t)}
        </aside>
        <section>
          ${renderPowerGridBanner(itemResult, powerResult, t)}
          ${renderItemKpis(itemResult, t)}
          <div class="panel">
            <div class="result-tabs">
              ${tabs.map((tab) =>
                `<button type="button" class="res-tab ${activeTab === tab.id ? 'active' : ''}" data-action="item-res-tab" data-tab="${esc(tab.id)}">${esc(tab.label)}</button>`
              ).join('')}
            </div>
            <div class="panel-body">
              ${tabBody}
            </div>
          </div>
        </section>
      </div>
    `;

    // Populate quick search results list
    renderQuickResults(t);

    // Mount interactive graph canvas after DOM insertion
    if (activeTab === 'graph') {
      mountGraph(document.getElementById('itemGraphContainer'), itemResult && itemResult.graphModel, state, t);
    }
  }

  root.SatisPlaner.itemPlanner = {
    render
  };
})(window);
