(function (root) {
  'use strict';

  const gd = root.SatisPlaner.gameData;

  function fmtNum(val) {
    if (!Number.isFinite(val)) return '0';
    if (Math.abs(val) >= 1000) return val.toLocaleString('de-DE', { maximumFractionDigits: 1 });
    if (Math.abs(val) >= 10) return val.toLocaleString('de-DE', { maximumFractionDigits: 1 });
    return val.toLocaleString('de-DE', { maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderChipList(items, lang, t, kind) {
    const entries = Object.entries(items || {}).filter(([, v]) => v > 1e-9);
    if (!entries.length) return '';
    return entries.map(([item, val]) => {
      const name = (t.items && t.items[item]) || item;
      const unit = gd.FLUIDS.has(item) ? 'm³' : '';
      const cls = kind === 'out' ? 'flow-chip out' : 'flow-chip in';
      return `<span class="${cls}">${kind === 'out' ? '→ ' : ''}${fmtNum(val)}${unit ? ' ' + unit : ''} ${escapeHtml(name)}</span>`;
    }).join('');
  }

  function renderFlowDiagram(result, lang, t) {
    const stages = result.flowStages || [];
    if (!stages.length) {
      return `<div class="empty-state">${escapeHtml(t.noNodes)}</div>`;
    }

    const html = stages.map((stage, idx) => {
      const stageTitle = (t.flowStages && t.flowStages[stage.key]) || stage.key;
      const cardsHtml = stage.cards.map((card) => {
        const title = card.subItem
          ? `${t.buildings[card.building] || card.building} (${t.items[card.subItem] || card.subItem})`
          : (t.items[card.titleKey] || t.buildings[card.titleKey] || card.titleKey);
        const buildingLabel = t.buildings[card.building] || card.building;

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
            ${Object.keys(card.inputs || {}).length ? `<div class="flow-chips">${renderChipList(card.inputs, lang, t, 'in')}</div>` : ''}
            ${Object.keys(card.outputs || {}).length ? `<div class="flow-chips">${renderChipList(card.outputs, lang, t, 'out')}</div>` : ''}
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
  root.SatisPlaner.flowDiagram = { renderFlowDiagram };
})(window);
