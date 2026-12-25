(function (root) {
  'use strict';

  const gd = root.SatisPlaner.gameData;
  const calc = root.SatisPlaner.calc;
  const flowDiagram = root.SatisPlaner.flowDiagram;

  function ui() {
    return root.SatisPlaner.uiHelpers;
  }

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

  function fmtGuide(guide, baseClock) {
    if (!guide || guide.total === 0) return '0';
    if (guide.partial === 0) return `${guide.full}× ${fmt(baseClock, 1)}%`;
    if (guide.full === 0) return `1× ${fmt(guide.lastClock, 2)}%`;
    return `${guide.full}× ${fmt(baseClock, 1)}% + 1× ${fmt(guide.lastClock, 2)}%`;
  }

  function fmtStorageTime(minutes, t) {
    if (!minutes || !Number.isFinite(minutes)) return '—';
    if (minutes >= 60) return `${fmt(minutes / 60, 1)} ${t.kpiHours}`;
    return `${fmt(minutes, 1)} ${t.kpiMin}`;
  }

  function setTextIf(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderHeader(state, t) {
    setTextIf('brandTitle', t.appTitle);
    setTextIf('brandSubtitle', t.appSubtitle);
    setTextIf('navPowerLabel', t.navPower);
    setTextIf('navItemsLabel', t.navItems);
    setTextIf('step2Pill', t.step2Badge);
    setTextIf('copyBlueprintLabel', t.copyBlueprint);
    setTextIf('resetBtnLabel', t.resetBtn);
    setTextIf('shareLinkLabel', t.shareLink);
    setTextIf('exportJsonLabel', t.exportJson);
    setTextIf('importJsonLabel', t.importJson);

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.view);
    });
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });

    const presetSelect = document.getElementById('presetSelect');
    if (presetSelect) {
      const presets = root.SatisPlaner.PRESETS || [];
      presetSelect.innerHTML = `<option value="">${esc(t.presetPlaceholder)}</option>` +
        presets.map((p) => `<option value="${esc(p.id)}">${esc((t.presets && t.presets[p.id]) || p.id)}</option>`).join('');
    }
  }

  function renderPowerTypeBar(state, t) {
    const nEl = document.getElementById('typeTabNuclear');
    const fEl = document.getElementById('typeTabFuel');
    const cEl = document.getElementById('typeTabCoal');
    if (nEl) nEl.innerHTML = `<span>☢</span> ${esc(t.powerTypeNuclear)}`;
    if (fEl) fEl.innerHTML = `<span>🛢</span> ${esc(t.powerTypeFuel)}`;
    if (cEl) cEl.innerHTML = `<span>⛏</span> ${esc(t.powerTypeCoal)}`;

    document.querySelectorAll('.type-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.type === state.powerType);
    });
  }

  function renderNodesPanel(state, result, t) {
    const type = state.powerType;
    const nodes = result.nodeSummary.details;
    const isFluid = type === 'fuel';
    const unit = isFluid ? t.unitM3Min : t.unitPerMin;
    const nodeTitleBase = type === 'fuel' ? t.nodeOil : type === 'coal' ? t.nodeCoal : t.nodeUranium;

    setTextIf('nodesHeading', t.nodesHeading);
    setTextIf('addNodeBtn', t.addNode);

    const listEl = document.getElementById('nodesList');
    if (!nodes.length) {
      listEl.innerHTML = `<div class="empty-state">${esc(t.noNodes)}</div>`;
    } else {
      listEl.innerHTML = nodes.map((node, idx) => {
        const minerOrPipe = isFluid
          ? `
            <div class="field">
              <label>${esc(t.pipeLabel)}</label>
              <select data-action="node-pipe" data-id="${esc(node.id)}">
                ${Object.entries(gd.PIPES).map(([k, v]) =>
                  `<option value="${k}" ${node.pipe === k ? 'selected' : ''}>${v.label} (${v.cap} m³)</option>`
                ).join('')}
              </select>
            </div>`
          : `
            <div class="field">
              <label>${esc(t.minerLabel)}</label>
              <select data-action="node-miner" data-id="${esc(node.id)}">
                ${Object.entries(gd.MINERS).map(([k, v]) =>
                  `<option value="${k}" ${node.miner === k ? 'selected' : ''}>Miner ${v.label}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label>${esc(t.beltLabel)}</label>
              <select data-action="node-belt" data-id="${esc(node.id)}">
                ${Object.entries(gd.BELTS).map(([k, v]) =>
                  `<option value="${k}" ${node.belt === k ? 'selected' : ''}>${v.label} (${v.cap}/min)</option>`
                ).join('')}
              </select>
            </div>`;

        const clockButtons = [100, 150, 200, 250].map((c) =>
          `<button type="button" class="chip-btn ${Math.round(node.clock) === c ? 'active' : ''}" data-action="node-clock-preset" data-id="${esc(node.id)}" data-value="${c}">${c}%</button>`
        ).join('');

        return `
          <div class="node-card ${node.isCapped ? 'is-capped' : ''}">
            <div class="node-card-head">
              <div class="node-title">
                <span>#${idx + 1}</span>
                <span>${esc(nodeTitleBase)}</span>
                ${node.isCapped ? `<span class="cap-badge">⚠ ${esc(t.cappedWarning)}</span>` : ''}
              </div>
              <div class="node-actions">
                <button type="button" class="btn btn-sm" title="${esc(t.duplicate)}" data-action="dup-node" data-id="${esc(node.id)}">⧉</button>
                <button type="button" class="btn btn-sm btn-danger" title="${esc(t.remove)}" data-action="remove-node" data-id="${esc(node.id)}">✕</button>
              </div>
            </div>

            <div class="node-grid">
              <div class="field">
                <label>${esc(t.purityNormal)} / Purity</label>
                <select data-action="node-purity" data-id="${esc(node.id)}">
                  <option value="impure" ${node.purity === 'impure' ? 'selected' : ''}>${esc(t.purityImpure)}</option>
                  <option value="normal" ${node.purity === 'normal' ? 'selected' : ''}>${esc(t.purityNormal)}</option>
                  <option value="pure" ${node.purity === 'pure' ? 'selected' : ''}>${esc(t.purityPure)}</option>
                </select>
              </div>
              ${minerOrPipe}
            </div>

            <div class="field">
              <label>${esc(t.clockLabel)} (${fmt(node.clock, 0)}% • ${node.shards} Shard${node.shards === 1 ? '' : 's'} • ${fmt(node.power, 1)} MW)</label>
              <div class="clock-row">
                <input type="range" min="1" max="250" step="1" value="${node.clock}" data-action="node-clock" data-id="${esc(node.id)}" />
                <input type="number" min="1" max="250" step="1" value="${node.clock}" data-action="node-clock" data-id="${esc(node.id)}" />
              </div>
              <div class="clock-presets">${clockButtons}</div>
            </div>

            <div class="node-footer">
              <span>${esc(t.rawOutput)}: <strong class="mono">${fmt(node.rawRate, 1)} ${esc(unit)}</strong></span>
              <span>${esc(t.effectiveOutput)}: <span class="rate-highlight">${fmt(node.effectiveRate, 1)} ${esc(unit)}</span></span>
            </div>
          </div>
        `;
      }).join('');
    }

    const totalEl = document.getElementById('nodesTotalBar');
    totalEl.innerHTML = `
      <span>${esc(t.totalInput)} (${result.nodeSummary.count} Nodes)</span>
      <strong class="rate-highlight">${fmt(result.totalInput, 1)} ${esc(unit)}</strong>
    `;

    const noteEl = document.getElementById('nodesHintNote');
    noteEl.textContent = type === 'nuclear' ? t.mapLimitNote : '';
    noteEl.classList.toggle('hidden', type !== 'nuclear');
  }

  function renderRecipesPanel(state, t) {
    setTextIf('recipesHeading', t.recipesHeading);
    const body = document.getElementById('recipesBody');
    const opt = state.options;
    const h = ui();

    let html = '<div class="recipe-group">';

    if (state.powerType === 'nuclear') {
      const showPlutonium = opt.wasteStrategy !== 'store';
      html += `
        <div class="field">
          <label>${esc(t.cellRecipeLabel)}</label>
          <select data-action="opt" data-key="uraniumCellRecipe">
            <option value="std" ${opt.uraniumCellRecipe === 'std' ? 'selected' : ''}>${esc(t.recipes.encased_uranium_cell_std)}</option>
            <option value="alt" ${opt.uraniumCellRecipe === 'alt' ? 'selected' : ''}>${esc(t.recipes.encased_uranium_cell_alt)}</option>
          </select>
        </div>
        <div class="field">
          <label>${esc(t.rodRecipeLabel)}</label>
          <select data-action="opt" data-key="uraniumRodRecipe">
            <option value="std" ${opt.uraniumRodRecipe === 'std' ? 'selected' : ''}>${esc(t.recipes.uranium_fuel_rod_std)}</option>
            <option value="alt" ${opt.uraniumRodRecipe === 'alt' ? 'selected' : ''}>${esc(t.recipes.uranium_fuel_rod_alt)}</option>
          </select>
        </div>
        <div class="field">
          <label>${esc(t.wasteStrategyLabel)}</label>
          <select data-action="opt" data-key="wasteStrategy">
            <option value="store" ${opt.wasteStrategy === 'store' ? 'selected' : ''}>${esc(t.wasteStore)}</option>
            <option value="sink" ${opt.wasteStrategy === 'sink' ? 'selected' : ''}>${esc(t.wasteSink)}</option>
            <option value="burn" ${opt.wasteStrategy === 'burn' ? 'selected' : ''}>${esc(t.wasteBurn)}</option>
            <option value="ficsonium" ${opt.wasteStrategy === 'ficsonium' ? 'selected' : ''}>${esc(t.wasteFicsonium)}</option>
          </select>
        </div>
      `;
      if (showPlutonium) {
        html += `
          <div class="field">
            <label>${esc(t.plutoniumCellRecipeLabel)}</label>
            <select data-action="opt" data-key="plutoniumCellRecipe">
              <option value="std" ${opt.plutoniumCellRecipe === 'std' ? 'selected' : ''}>${esc(t.recipes.plutonium_cell_std)}</option>
              <option value="alt" ${opt.plutoniumCellRecipe === 'alt' ? 'selected' : ''}>${esc(t.recipes.plutonium_cell_alt)}</option>
            </select>
          </div>
          <div class="field">
            <label>${esc(t.plutoniumRodRecipeLabel)}</label>
            <select data-action="opt" data-key="plutoniumRodRecipe">
              <option value="std" ${opt.plutoniumRodRecipe === 'std' ? 'selected' : ''}>${esc(t.recipes.plutonium_rod_std)}</option>
              <option value="alt" ${opt.plutoniumRodRecipe === 'alt' ? 'selected' : ''}>${esc(t.recipes.plutonium_rod_alt)}</option>
            </select>
          </div>
        `;
      }
    } else if (state.powerType === 'fuel') {
      html += `
        <div class="field">
          <label>${esc(t.fuelPathLabel)}</label>
          <select data-action="opt" data-key="fuelPath">
            <option value="fuel_std" ${opt.fuelPath === 'fuel_std' ? 'selected' : ''}>${esc(t.recipes.fuel_std)}</option>
            <option value="fuel_diluted" ${opt.fuelPath === 'fuel_diluted' ? 'selected' : ''}>${esc(t.recipes.fuel_diluted)}</option>
            <option value="turbofuel_std" ${opt.fuelPath === 'turbofuel_std' ? 'selected' : ''}>${esc(t.recipes.turbofuel_std)}</option>
            <option value="turbofuel_blend" ${opt.fuelPath === 'turbofuel_blend' ? 'selected' : ''}>${esc(t.recipes.turbofuel_blend)}</option>
            <option value="rocket_std" ${opt.fuelPath === 'rocket_std' ? 'selected' : ''}>${esc(t.recipes.rocket_std)}</option>
            <option value="rocket_nitro" ${opt.fuelPath === 'rocket_nitro' ? 'selected' : ''}>${esc(t.recipes.rocket_nitro)}</option>
          </select>
        </div>
      `;
    } else {
      html += `
        <div class="field">
          <label>${esc(t.coalPathLabel)}</label>
          <select data-action="opt" data-key="coalPath">
            <option value="coal_std" ${opt.coalPath === 'coal_std' ? 'selected' : ''}>${esc(t.recipes.coal_std)}</option>
            <option value="coal_compacted" ${opt.coalPath === 'coal_compacted' ? 'selected' : ''}>${esc(t.recipes.coal_compacted)}</option>
          </select>
        </div>
      `;
    }

    const genClockButtons = [100, 150, 200, 250].map((c) =>
      `<button type="button" class="chip-btn ${Math.round(opt.genClock) === c ? 'active' : ''}" data-action="gen-clock-preset" data-value="${c}">${c}%</button>`
    ).join('');

    html += `
      <div class="field">
        <label>${esc(t.genClockLabel)} (${fmt(opt.genClock, 0)}%)</label>
        <div class="clock-row">
          <input type="range" min="1" max="250" step="1" value="${opt.genClock}" data-action="gen-clock" />
          <input type="number" min="1" max="250" step="1" value="${opt.genClock}" data-action="gen-clock" />
        </div>
        <div class="clock-presets">${genClockButtons}</div>
        <div class="hint-note">${esc(t.genClockHint)}</div>
      </div>
    `;

    // New Overclock Mode & Global Logistics controls
    if (h) {
      html += h.renderClockModeControls(opt, 'power', t);
      html += h.renderLogisticsControls(state, t);
    }

    html += '</div>';
    body.innerHTML = html;
  }

  function renderKpis(result, t) {
    const kpiEl = document.getElementById('kpiGrid');
    const netRatio = result.grossMW > 0 ? (result.netMW / result.grossMW) * 100 : 0;
    const avgSelf = result.avgMW !== undefined ? result.avgMW : result.selfPowerMW;
    const peakSelf = result.peakMW !== undefined ? result.peakMW : result.selfPowerMW;
    const hasPeakSpike = peakSelf > avgSelf + 0.5;
    const batteries = result.recommendedBatteries || 0;
    const sinkPoints = result.sinkPointsPerMin || 0;
    const totalLoops = result.totalSomersloops || 0;

    let wasteTitle = t.kpiWaste;
    let wasteVal = t.kpiZeroWaste;
    let wasteSub = '';
    let wasteClass = 'green';

    const wasteEntries = Object.entries(result.waste || {}).filter(([, v]) => v > 1e-9);
    const sunkEntries = Object.entries(result.sunk || {}).filter(([, v]) => v > 1e-9);
    const bpEntries = Object.entries(result.byproducts || {}).filter(([, v]) => v > 1e-9);

    if (wasteEntries.length) {
      const [item, val] = wasteEntries[0];
      wasteVal = `${fmt(val, 1)}/min`;
      wasteSub = `${t.items[item] || item} • ${t.kpiStorageTime}: ${fmtStorageTime(result.storageFillMinutes, t)}`;
      wasteClass = 'red';
    } else if (sunkEntries.length) {
      const [item, val] = sunkEntries[0];
      wasteVal = t.kpiZeroWaste;
      wasteSub = `${t.kpiSunk}: ${fmt(val, 2)} ${t.items[item] || item}/min` +
        (sinkPoints > 0 ? ` • <strong class="mono text-warn">${fmtInt(sinkPoints)} ${esc(t.sinkPointsShort)}</strong>` : '');
      wasteClass = 'green';
    } else if (bpEntries.length) {
      wasteVal = bpEntries.map(([k, v]) => `${fmt(v, 0)} ${t.items[k] || k}`).join(' • ');
      wasteSub = result.water.net > 0 ? `${t.kpiWater}: ${fmt(result.water.net, 0)} m³/min` : '';
      wasteClass = 'cyan';
    } else {
      wasteSub = `${t.kpiWater}: ${fmt(result.water.net, 0)} m³/min (${result.water.extractorsCount}× Ext.)`;
      wasteClass = result.powerType === 'nuclear' ? 'green' : 'cyan';
    }

    const plantLabel = t.buildings[result.plants.building] || result.plants.building;
    let plantSub = `${fmt(result.plants.exactCount, 2)} exakt`;
    if (result.powerType === 'nuclear' && result.plants.breakdown) {
      const parts = [];
      if (result.plants.breakdown.uranium > 0) parts.push(`U: ${fmt(result.plants.breakdown.uranium, 2)}`);
      if (result.plants.breakdown.plutonium > 0) parts.push(`Pu: ${fmt(result.plants.breakdown.plutonium, 2)}`);
      if (result.plants.breakdown.ficsonium > 0) parts.push(`Fi: ${fmt(result.plants.breakdown.ficsonium, 2)}`);
      if (parts.length > 1) plantSub = parts.join(' • ');
      else plantSub = fmtGuide(result.plants.guide, result.genClock);
    } else {
      plantSub = fmtGuide(result.plants.guide, result.genClock);
    }

    kpiEl.innerHTML = `
      <div class="kpi-card gold">
        <div class="kpi-label">${esc(t.kpiGross)}</div>
        <div class="kpi-value">${esc(fmtMW(result.grossMW))}</div>
        <div class="kpi-sub">
          ${esc(t.kpiSelfUse)}: -${esc(fmtMW(result.selfPowerMW))}
          ${hasPeakSpike ? `<br/><span class="text-warn mono">${esc(t.peakMW)}: -${esc(fmtMW(peakSelf))}</span>` : ''}
        </div>
      </div>
      <div class="kpi-card green">
        <div class="kpi-label">${esc(t.kpiNet)}</div>
        <div class="kpi-value">${esc(fmtMW(result.netMW))}</div>
        <div class="kpi-sub">
          ${fmt(netRatio, 1)}% Effizienz • ${result.totalBuildings} ${esc(t.kpiBuildings)}
          ${batteries > 0 ? `<br/><span class="text-cyan">${esc(t.batteriesHint.replace('{count}', batteries).replace('{mw}', fmtMW(Math.max(0, peakSelf - avgSelf))))}</span>` : ''}
        </div>
      </div>
      <div class="kpi-card orange">
        <div class="kpi-label">${esc(t.kpiPlants)} (${esc(plantLabel)})</div>
        <div class="kpi-value">${result.plants.totalCount}×</div>
        <div class="kpi-sub">
          ${esc(plantSub)} • ${result.totalShards} Shards
          ${totalLoops > 0 ? ` • <span class="text-purple">${totalLoops} Loops</span>` : ''}
        </div>
      </div>
      <div class="kpi-card ${wasteClass}">
        <div class="kpi-label">${esc(wasteTitle)}</div>
        <div class="kpi-value" style="font-size: ${wasteVal.length > 18 ? '16px' : '22px'};">${esc(wasteVal)}</div>
        <div class="kpi-sub">${wasteSub}</div>
      </div>
    `;
  }

  function renderResultTabs(state, t) {
    const tabsEl = document.getElementById('resultTabs');
    const tabs = [
      { id: 'resources', label: t.tabResources },
      { id: 'machines', label: t.tabMachines },
      { id: 'flow', label: t.tabFlow },
      { id: 'compare', label: t.tabCompare },
      { id: 'costs', label: t.tabCosts },
      { id: 'checklist', label: t.tabChecklist }
    ];
    tabsEl.innerHTML = tabs.map((tab) =>
      `<button type="button" class="res-tab ${state.resultTab === tab.id ? 'active' : ''}" data-action="res-tab" data-tab="${tab.id}">${esc(tab.label)}</button>`
    ).join('');
  }

  function renderResourcesTab(state, result, t) {
    const h = ui();
    const logistics = state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' };
    const mapUsage = result.resourceMapUsage || {};
    const expand = !!state.options.expandRaw;
    let displayItems = {};
    let expansion = null;

    if (expand) {
      expansion = calc.expandToRawResources(result.supplies);
      displayItems = { ...expansion.raw, ...expansion.highLevel };
    } else {
      displayItems = { ...result.supplies };
    }

    const extraWater = expand && displayItems.water ? displayItems.water : 0;
    if (expand && displayItems.water) {
      delete displayItems.water;
    }

    const rows = [];
    if (result.totalInput > 1e-9) {
      rows.push({
        item: result.inputItem,
        rate: result.totalInput,
        category: 'raw',
        note: `${result.nodeSummary.count} Node(s)`
      });
    }
    const combinedWater = result.water.net + extraWater;
    if (combinedWater > 1e-9) {
      const notes = [];
      if (result.recycledNotes.water) {
        notes.push(t.recycledNote.replace('{amount}', fmt(result.recycledNotes.water, 1)));
      }
      if (extraWater > 1e-9) {
        notes.push(`+${fmt(extraWater, 1)} m³ Sub-Fabrik`);
      }
      if (!notes.length) {
        notes.push(`${fmt(result.water.extractorsExact, 2)}× ${t.buildings.water_extractor}`);
      }
      rows.push({
        item: 'water',
        rate: combinedWater,
        category: 'fluid',
        note: notes.join(' • ')
      });
    }

    const sortedItems = Object.entries(displayItems)
      .filter(([, v]) => v > 1e-9)
      .sort((a, b) => b[1] - a[1]);

    for (const [item, rate] of sortedItems) {
      let category = 'intermediate';
      if (gd.HIGH_LEVEL_SUPPLIERS.has(item)) category = 'highlevel';
      else if (gd.FLUIDS.has(item)) category = 'fluid';
      else if (gd.RAW_RESOURCES.has(item)) category = 'raw';

      let note = '';
      if (result.recycledNotes[item]) {
        note = t.recycledNote.replace('{amount}', fmt(result.recycledNotes[item], 1));
      } else if (item === 'dark_matter_residue' && result.powerType === 'nuclear') {
        note = t.ficsoniumDmrNote;
      }
      rows.push({ item, rate, category, note });
    }

    const catLabel = {
      raw: t.catRaw,
      intermediate: t.catIntermediate,
      highlevel: t.catHighLevel,
      fluid: t.catFluid,
      byproduct: t.catByproduct,
      waste: t.catWaste,
      sunk: t.catSunk
    };

    let html = `
      <div class="toggle-bar">
        <label class="switch-label">
          <input type="checkbox" id="expandRawToggle" ${expand ? 'checked' : ''} />
          <span>${esc(t.expandRawLabel)}</span>
        </label>
        <span class="text-muted" style="font-size: 11px;">${esc(t.expandRawHint)} ${result.wasteStrategy === 'ficsonium' ? esc(t.highLevelNote) : ''}</span>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${esc(t.colItem)}</th>
              <th class="num-col">${esc(t.colRate)}</th>
              <th>${esc(t.colLogistics)}</th>
              <th style="min-width: 170px;">${esc(t.colMapLimit)}</th>
              <th>${esc(t.colCategory)}</th>
              <th>${esc(t.colNotes)}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => {
              const unit = gd.FLUIDS.has(r.item) ? 'm³/min' : '/min';
              const showLimit = r.category === 'raw';
              return `
                <tr>
                  <td><strong>${esc(t.items[r.item] || r.item)}</strong></td>
                  <td class="num-col">${fmt(r.rate, 2)} ${unit}</td>
                  <td>${h ? h.renderBeltPipeBadge(r.item, r.rate, logistics) : '—'}</td>
                  <td>${showLimit && h ? h.renderMapLimitBar(r.item, r.rate, mapUsage, t) : '<span class="text-muted">—</span>'}</td>
                  <td><span class="badge ${r.category}">${esc(catLabel[r.category] || r.category)}</span></td>
                  <td class="text-muted" style="font-size: 12px;">${esc(r.note)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    // Water Logistics + Byproducts/Waste boxes
    const infoBoxes = [];
    if (result.water.gross > 1e-9) {
      infoBoxes.push(`
        <div class="info-box water">
          <h3>💧 ${esc(t.waterLogisticsHeading)}</h3>
          <div class="stat-row"><span>${esc(t.kpiWater)} (netto)</span><strong class="mono">${fmt(result.water.net, 1)} m³/min</strong></div>
          ${result.water.recycled > 1e-9 ? `<div class="stat-row"><span>Recycled (NFU)</span><strong class="mono text-pos">-${fmt(result.water.recycled, 1)} m³/min</strong></div>` : ''}
          <div class="stat-row"><span>${esc(t.kpiExtractors)}</span><strong class="mono">${result.water.extractorsCount}× (${fmt(result.water.extractorsExact, 2)})</strong></div>
          <div class="stat-row"><span>${esc(t.kpiPipesMk2)}</span><strong class="mono">${result.water.pipesMk2}×</strong></div>
        </div>
      `);
    }

    const bpEntries = Object.entries(result.byproducts || {}).filter(([, v]) => v > 1e-9);
    const wasteEntries = Object.entries(result.waste || {}).filter(([, v]) => v > 1e-9);
    const sunkEntries = Object.entries(result.sunk || {}).filter(([, v]) => v > 1e-9);
    if (bpEntries.length || wasteEntries.length || sunkEntries.length) {
      infoBoxes.push(`
        <div class="info-box ${wasteEntries.length ? 'waste' : 'bonus'}">
          <h3>${wasteEntries.length ? '☢' : '♻'} ${esc(t.byproductsHeading)}</h3>
          ${wasteEntries.map(([k, v]) => `
            <div class="stat-row"><span class="text-neg">${esc(t.items[k] || k)}</span><strong class="mono text-neg">${fmt(v, 2)}/min</strong></div>
            <div class="stat-row"><span class="text-muted">${esc(t.kpiStorageTime)}</span><strong class="mono">${esc(fmtStorageTime(result.storageFillMinutes, t))}</strong></div>
          `).join('')}
          ${sunkEntries.map(([k, v]) => `
            <div class="stat-row"><span>${esc(t.items[k] || k)} (${esc(t.catSunk)})</span><strong class="mono text-pos">${fmt(v, 2)}/min</strong></div>
            ${result.sinkPointsPerMin > 0 ? `<div class="stat-row"><span>${esc(t.sinkPointsLabel)}</span><strong class="mono text-warn">${fmtInt(result.sinkPointsPerMin)}</strong></div>` : ''}
            <div class="hint-note">${esc(t.wasteSinkNote)}</div>
          `).join('')}
          ${bpEntries.map(([k, v]) => `
            <div class="stat-row"><span>${esc(t.items[k] || k)}</span><strong class="mono text-pos">${fmt(v, 1)}/min</strong></div>
          `).join('')}
          ${result.bonusCoal ? `
            <div class="hint-note text-pos">${esc(t.bonusCoalNote.replace('{gens}', fmt(result.bonusCoal.generators, 1)).replace('{mw}', fmt(result.bonusCoal.mw, 0)))}</div>
          ` : ''}
        </div>
      `);
    }

    if (infoBoxes.length) {
      html += `<div class="info-grid">${infoBoxes.join('')}</div>`;
    }

    if (expand && expansion && expansion.machines.length) {
      html += `
        <div class="section-subtitle">${esc(t.subFactoryHeading)} (+${fmtMW(expansion.subFactoryPower)}, +${expansion.subFactoryBuildings} Gebäude)</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${esc(t.colItem)}</th>
                <th>${esc(t.colBuilding)}</th>
                <th class="num-col">${esc(t.colCount)}</th>
                <th>${esc(t.colBuildGuide)}</th>
                <th class="num-col">${esc(t.colPower)}</th>
              </tr>
            </thead>
            <tbody>
              ${expansion.machines.map((m) => `
                <tr>
                  <td>${esc(t.items[m.item] || m.item)}</td>
                  <td class="text-muted">${esc(t.buildings[m.building] || m.building)}</td>
                  <td class="num-col">${m.totalCount}× <span class="text-muted">(${fmt(m.exactCount, 2)})</span></td>
                  <td class="mono" style="font-size: 11px;">${esc(fmtGuide(m.guide, 100))}</td>
                  <td class="num-col text-neg">-${fmt(m.power, 1)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    return html;
  }

  function renderMachinesTab(state, result, t) {
    const h = ui();
    const logistics = state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' };
    const overrides = state.overrides || {};
    const rows = [];

    if (result.nodeSummary.count > 0) {
      const bKey = result.powerType === 'fuel' ? 'oil_extractor' : 'miner';
      rows.push({
        id: null,
        label: t.buildings[bKey] || bKey,
        sub: result.nodeSummary.details.map((d) => `${t.purityImpure === 'Unrein' ? (d.purity === 'pure' ? 'Rein' : d.purity === 'impure' ? 'Unrein' : 'Normal') : d.purity} ${d.clock}%`).join(', '),
        count: result.nodeSummary.count,
        exact: result.nodeSummary.count,
        guide: `${result.nodeSummary.count}× Nodes`,
        power: -result.nodeSummary.totalPower,
        peakPower: -result.nodeSummary.totalPower,
        shards: result.nodeSummary.totalShards,
        somersloops: 0,
        outItem: result.inputItem,
        outRate: result.totalInput,
        isGenerator: false,
        isOverridden: false
      });
    }

    for (const s of result.steps) {
      const bLabel = t.buildings[s.building] || s.building;
      const itemLabel = t.recipes[s.labelKey] || t.items[s.labelKey] || t.buildings[s.labelKey] || t.items[s.id] || t.buildings[s.id] || s.id;
      const outEntry = Object.entries(s.outputs || {})[0];
      const guide = s.clockSummary || fmtGuide({ full: s.fullCount, partial: s.partialCount, lastClock: s.lastClock, total: s.totalCount }, s.baseClock);
      const peakP = s.peakPower !== undefined ? s.peakPower : (s.peakPowerMW !== undefined ? s.peakPowerMW : s.totalPower);
      const totalLoops = s.totalSomersloops !== undefined ? s.totalSomersloops : (s.somersloops || 0);
      rows.push({
        id: s.id,
        label: bLabel,
        sub: itemLabel,
        count: s.totalCount,
        exact: s.exactCount,
        guide,
        power: s.isGenerator ? s.totalPower : -s.totalPower,
        peakPower: s.isGenerator ? peakP : -peakP,
        shards: s.shards,
        somersloops: totalLoops,
        outItem: outEntry ? outEntry[0] : null,
        outRate: outEntry ? outEntry[1] : 0,
        isGenerator: s.isGenerator,
        isOverridden: !!(s.hasOverride || overrides[s.id])
      });
    }

    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${esc(t.colBuilding)}</th>
              <th class="num-col">${esc(t.colCount)}</th>
              <th>${esc(t.colBuildGuide)}</th>
              <th>${esc(t.colLogistics)}</th>
              <th class="num-col">${esc(t.colPeakPower)}</th>
              <th class="num-col">${esc(t.colShards)}</th>
              <th class="num-col">${esc(t.colSomersloops)}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr class="${r.isOverridden ? 'row-override' : ''}">
                <td>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong>${esc(r.label)}</strong>
                    ${r.isOverridden ? `<span class="badge waste">${esc(t.graphOverride)}</span>` : ''}
                  </div>
                  <div class="text-muted" style="font-size: 11px;">${esc(r.sub)}</div>
                </td>
                <td class="num-col">${r.count}× <span class="text-muted">(${fmt(r.exact, 2)})</span></td>
                <td class="mono" style="font-size: 12px;">${esc(r.guide)}</td>
                <td>${r.outItem && h ? h.renderBeltPipeBadge(r.outItem, r.outRate, logistics) : '<span class="text-muted">—</span>'}</td>
                <td class="num-col ${r.isGenerator ? 'text-pos' : 'text-neg'}">
                  ${r.isGenerator ? '+' : ''}${fmt(r.power, 1)} MW
                  ${!r.isGenerator && Math.abs(r.peakPower) > Math.abs(r.power) + 0.1 ? `<div class="text-muted" style="font-size:10px;">Peak ${fmt(r.peakPower, 1)}</div>` : ''}
                </td>
                <td class="num-col">${r.shards || 0}</td>
                <td class="num-col ${r.somersloops > 0 ? 'text-purple' : 'text-muted'}">${r.somersloops || 0}</td>
                <td class="num-col">
                  ${r.isOverridden && r.id ? `<button type="button" class="btn btn-sm btn-danger" title="${esc(t.graphResetOverride)}" data-action="reset-override" data-id="${esc(r.id)}">↺</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCompareTab(state, result, t) {
    const list = calc.compareEfficiency(state);
    const maxNet = Math.max(1, ...list.map((v) => v.result.netMW));
    const baseNet = list[0] ? list[0].result.netMW : 0;
    const unit = state.powerType === 'fuel' ? t.unitM3Min : t.unitPerMin;

    return `
      <div style="margin-bottom: 14px;">
        <h3 style="margin: 0 0 4px; font-family: var(--font-display); font-size: 15px;">${esc(t.compareHeading)}</h3>
        <div class="text-muted" style="font-size: 12px;">${esc(t.compareSub.replace('{input}', `${fmt(result.totalInput, 1)} ${unit} ${t.items[result.inputItem] || result.inputItem}`))}</div>
      </div>
      <div class="compare-list">
        ${list.map((entry) => {
          const r = entry.result;
          const pct = Math.max(0, Math.min(100, (r.netMW / maxNet) * 100));
          const isBest = Math.abs(r.netMW - maxNet) < 0.1 && maxNet > 1;
          const deltaPct = baseNet > 0 ? ((r.netMW - baseNet) / baseNet) * 100 : 0;
          const title = state.lang === 'en' ? entry.labelEn : entry.label;
          const optsJson = esc(JSON.stringify(entry.opts));

          return `
            <div class="compare-card ${entry.isActive ? 'active' : ''}">
              <div class="compare-head">
                <div>
                  <span class="compare-title">${esc(title)}</span>
                  ${isBest ? `<span class="badge byproduct" style="margin-left: 8px;">MAX MW</span>` : ''}
                  ${entry.isActive ? `<span class="badge raw" style="margin-left: 6px;">${esc(t.compareActive)}</span>` : ''}
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                  <strong class="mono ${isBest ? 'text-pos' : 'text-warn'}" style="font-size: 14px;">${esc(fmtMW(r.netMW))}</strong>
                  ${entry.isActive ? '' : `<button type="button" class="btn btn-sm btn-primary" data-action="apply-compare" data-opts="${optsJson}">${esc(t.compareApply)}</button>`}
                </div>
              </div>
              <div class="compare-bar-track">
                <div class="compare-bar-fill ${isBest ? 'best' : ''}" style="width: ${pct.toFixed(1)}%;"></div>
              </div>
              <div class="compare-meta">
                <span>${esc(t.compareGross)}: <strong class="mono">${esc(fmtMW(r.grossMW))}</strong></span>
                <span>${esc(t.compareSelf)}: <strong class="mono">-${esc(fmtMW(r.selfPowerMW))}</strong></span>
                <span>${esc(t.comparePlants)}: <strong class="mono">${r.plants.totalCount}×</strong></span>
                <span>${esc(t.compareWater)}: <strong class="mono">${fmt(r.water.net, 0)} m³/min</strong></span>
                ${deltaPct > 0.05 ? `<span class="text-pos">${esc(t.compareDelta)}: +${fmt(deltaPct, 1)}%</span>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function render(state, powerResult, itemResult) {
    const t = root.SatisPlaner.i18n[state.lang] || root.SatisPlaner.i18n.de;
    const h = ui();

    renderHeader(state, t);

    const powerView = document.getElementById('powerPlannerView');
    const itemsView = document.getElementById('itemPlannerView');
    if (powerView) powerView.classList.toggle('hidden', state.view !== 'power');
    if (itemsView) itemsView.classList.toggle('hidden', state.view !== 'items');

    if (state.view === 'items') {
      if (root.SatisPlaner.itemPlanner && typeof root.SatisPlaner.itemPlanner.render === 'function') {
        root.SatisPlaner.itemPlanner.render(state, itemResult, powerResult);
      }
      return;
    }

    const result = powerResult;
    renderPowerTypeBar(state, t);
    renderNodesPanel(state, result, t);
    renderRecipesPanel(state, t);
    renderKpis(result, t);
    renderResultTabs(state, t);

    const bodyEl = document.getElementById('resultBody');
    if (result.totalInput <= 1e-9) {
      bodyEl.innerHTML = `<div class="empty-state">${esc(t.noNodes)}</div>`;
      return;
    }

    if (state.resultTab === 'machines') {
      bodyEl.innerHTML = renderMachinesTab(state, result, t);
    } else if (state.resultTab === 'flow') {
      if (result.graphModel && root.SatisPlaner.graphCanvas && typeof root.SatisPlaner.graphCanvas.mount === 'function' && h) {
        bodyEl.innerHTML = `<div id="powerGraphContainer" class="graph-mount"></div>`;
        h.mountGraph(document.getElementById('powerGraphContainer'), result.graphModel, state, t);
      } else if (flowDiagram && typeof flowDiagram.renderFlowDiagram === 'function') {
        bodyEl.innerHTML = flowDiagram.renderFlowDiagram(result, state.lang, t);
      }
    } else if (state.resultTab === 'compare') {
      bodyEl.innerHTML = renderCompareTab(state, result, t);
    } else if (state.resultTab === 'costs') {
      bodyEl.innerHTML = h ? h.renderCostsTab(result.constructionCosts, t) : '';
    } else if (state.resultTab === 'checklist') {
      bodyEl.innerHTML = h ? h.renderChecklistTab(state, result.graphModel, 'power', t) : '';
    } else {
      bodyEl.innerHTML = renderResourcesTab(state, result, t);
    }
  }

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.render = {
    render,
    fmt,
    fmtInt,
    fmtMW,
    fmtGuide
  };
})(window);
