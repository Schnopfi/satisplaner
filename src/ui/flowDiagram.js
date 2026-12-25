(function (root) {
  'use strict';

  const gd = root.SatisPlaner && root.SatisPlaner.gameData;

  function fmtNum(val) {
    if (!Number.isFinite(val)) return '0';
    if (Math.abs(val) >= 10) return val.toLocaleString('de-DE', { maximumFractionDigits: 1 });
    return val.toLocaleString('de-DE', { maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderChipList(items, kind, t) {
    const entries = Object.entries(items || {}).filter(([, v]) => v > 1e-9);
    if (!entries.length) return '';
    return entries.map(([item, val]) => {
      const name = (t && t.items && t.items[item]) || item;
      const isFluid = Boolean(gd && gd.FLUIDS && gd.FLUIDS.has(item));
      const unit = isFluid ? 'm³' : '';
      const cls = kind === 'out' ? 'flow-chip out' : 'flow-chip in';
      return `<span class="${cls}">${kind === 'out' ? '→ ' : ''}${fmtNum(val)}${unit ? ' ' + unit : ''} ${escapeHtml(name)}</span>`;
    }).join('');
  }

  /**
   * Backwards-compatible mount helper: delegates directly to SatisPlaner.graphCanvas.mount
   * when result.graphModel is available.
   */
  function mountFlowDiagram(containerEl, result, opts) {
    if (!containerEl) return null;
    const gc = root.SatisPlaner && root.SatisPlaner.graphCanvas;
    if (result && result.graphModel && gc && typeof gc.mount === 'function') {
      return gc.mount(containerEl, result.graphModel, opts || {});
    }
    const lang = (opts && opts.lang) || 'de';
    const t = (opts && opts.t) || (root.SatisPlaner && root.SatisPlaner.i18n && root.SatisPlaner.i18n[lang]) || {};
    containerEl.innerHTML = renderFlowDiagram(result, lang, t);
    return null;
  }

  /**
   * Legacy HTML string renderer preserved for callers using flowStages directly.
   * When result contains a graphModel, emits a mount host marker plus fallback board.
   */
  function renderFlowDiagram(result, lang, t) {
    const tr = t || (root.SatisPlaner && root.SatisPlaner.i18n && root.SatisPlaner.i18n[lang || 'de']) || {};
    const stages = (result && result.flowStages) || [];
    if (!stages.length) {
      return `<div class="empty-state">${escapeHtml(tr.noNodes || 'No nodes')}</div>`;
    }

    const html = stages.map((stage, idx) => {
      const stageTitle = (tr.flowStages && tr.flowStages[stage.key]) || stage.key;
      const cardsHtml = (stage.cards || []).map((card) => {
        const buildings = tr.buildings || {};
        const items = tr.items || {};
        const title = card.subItem
          ? `${buildings[card.building] || card.building} (${items[card.subItem] || card.subItem})`
          : (items[card.titleKey] || buildings[card.titleKey] || card.titleKey);
        const buildingLabel = buildings[card.building] || card.building;

        const countDisplay = Number.isInteger(card.count)
          ? `${card.count}×`
          : `${fmtNum(card.count)}×`;

        const classes = ['flow-card'];
        if (card.isGenerator) classes.push('is-generator');
        if (card.isRecycled) classes.push('is-recycled');
        if (card.isSink) classes.push('is-sink');

        const powerBadge = card.isGenerator
          ? `<span class="flow-power pos">+${fmtNum(card.power)} MW</span>`
          : `<span class="flow-power neg">-${fmtNum(card.power)} MW</span>`;

        return `
          <div class="${classes.join(' ')}">
            <div class="flow-card-head">
              <span class="flow-count">${countDisplay}</span>
              <span class="flow-building">${escapeHtml(buildingLabel)}</span>
              ${powerBadge}
            </div>
            <div class="flow-card-title">${escapeHtml(title)}</div>
            ${Object.keys(card.inputs || {}).length ? `<div class="flow-chips">${renderChipList(card.inputs, 'in', tr)}</div>` : ''}
            ${Object.keys(card.outputs || {}).length ? `<div class="flow-chips">${renderChipList(card.outputs, 'out', tr)}</div>` : ''}
            ${card.isRecycled ? `<div class="flow-tag recycled">↻ Recycling Loop</div>` : ''}
            ${card.isSink ? `<div class="flow-tag sink">⬇ AWESOME Sink</div>` : ''}
          </div>
        `;
      }).join('');

      const arrow = idx < stages.length - 1
        ? `<div class="flow-arrow" aria-hidden="true"><span>→</span></div>`
        : '';

      return `
        <div class="flow-stage">
          <div class="flow-stage-header">${escapeHtml(stageTitle)}</div>
          <div class="flow-stage-cards">${cardsHtml}</div>
        </div>
        ${arrow}
      `;
    }).join('');

    return `<div class="flow-scroll"><div class="flow-board">${html}</div></div>`;
  }

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.flowDiagram = {
    renderFlowDiagram,
    mountFlowDiagram,
    mount: mountFlowDiagram
  };
})(window);
