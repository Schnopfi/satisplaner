(function (root) {
  'use strict';

  const gd = root.SatisPlaner.gameData;

  const RADIOACTIVE_ITEMS = new Set([
    'uranium',
    'encased_uranium_cell',
    'uranium_fuel_rod',
    'uranium_waste',
    'non_fissile_uranium',
    'plutonium_pellet',
    'encased_plutonium_cell',
    'plutonium_fuel_rod',
    'plutonium_waste',
    'ficsonium',
    'ficsonium_fuel_rod'
  ]);

  function addToMap(map, item, amount) {
    if (!amount || Math.abs(amount) < 1e-9) return;
    map[item] = (map[item] || 0) + amount;
  }

  function formatBuildGuide(exactCount, baseClock) {
    const eps = 1e-6;
    if (exactCount <= eps) return { full: 0, partial: 0, lastClock: 0, total: 0 };
    const full = Math.floor(exactCount + eps);
    const remainder = exactCount - full;
    if (remainder <= eps) {
      return { full, partial: 0, lastClock: 0, total: full };
    }
    return {
      full,
      partial: 1,
      lastClock: Math.round(remainder * baseClock * 100) / 100,
      total: full + 1
    };
  }

  function getPeakPowerPerUnit(recipeId, avgPowerPerUnit) {
    if (recipeId === 'plutonium_pellet') return 750;
    if (recipeId === 'encased_plutonium_cell_alt') return 500;
    if (recipeId === 'ficsonium') return 1500;
    if (recipeId === 'ficsonium_fuel_rod') return 2000;
    return avgPowerPerUnit;
  }

  function makeMachineStep(opts, ctx) {
    const isGenerator = !!opts.isGenerator;
    const isSink = !!opts.isSink;
    const overrides = (ctx && ctx.overrides) || {};
    const override = overrides[opts.id] || null;
    const hasOverride = !!(
      override &&
      ((override.clock !== undefined && override.clock !== null) ||
        (Number(override.somersloops) > 0))
    );

    const maxSomersloops = (!isGenerator && !isSink && gd.SOMERSLOOP_SLOTS[opts.building]) || 0;
    const loops = hasOverride && !isGenerator && !isSink
      ? Math.max(0, Math.min(maxSomersloops, Math.round(Number(override.somersloops) || 0)))
      : 0;

    let clockMode = 'standard';
    let customClock = opts.clock || 100;

    if (isSink) {
      clockMode = 'standard';
      customClock = 100;
    } else if (isGenerator) {
      // Generators scale linearly with genClock unless explicitly overridden per node
      clockMode = 'custom';
      customClock = (override && override.clock !== undefined && override.clock !== null)
        ? Number(override.clock)
        : (opts.clock || 100);
    } else if (override && override.clock !== undefined && override.clock !== null) {
      clockMode = 'custom';
      customClock = Number(override.clock);
    } else if (ctx && ctx.clockMode) {
      clockMode = ctx.clockMode;
      customClock = ctx.customClock || 100;
    }

    const avgBase = opts.powerPerUnit || 0;
    const peakBase = isGenerator || isSink
      ? avgBase
      : getPeakPowerPerUnit(opts.id, opts.peakPowerPerUnit || avgBase);

    const solved = isSink
      ? {
          effectiveExact: 1,
          exactCount: 1,
          totalCount: 1,
          fullCount: 1,
          partialCount: 0,
          lastClock: 0,
          clockPercent: 100,
          clockSummary: '1× @ 100%',
          shards: 0,
          outMult: 1,
          powerMult: 1,
          loops: 0,
          maxSlots: 0,
          totalLoops: 0,
          powerFactor: 1
        }
      : gd.solveClocking(
          opts.exactCount || 0,
          clockMode,
          customClock,
          loops,
          maxSomersloops,
          isGenerator
        );

    const totalPower = isGenerator
      ? (opts.exactCount || 0) * avgBase
      : solved.powerFactor * avgBase;
    const peakPower = isGenerator
      ? totalPower
      : solved.powerFactor * peakBase;

    return {
      id: opts.id,
      stage: opts.stage,
      building: opts.building,
      labelKey: opts.labelKey || opts.id,
      recipeId: opts.id,
      exactCount: solved.exactCount,
      exactBase: opts.exactCount || 0,
      totalCount: solved.totalCount,
      fullCount: solved.fullCount,
      partialCount: solved.partialCount,
      lastClock: solved.lastClock,
      baseClock: solved.clockPercent,
      clockPercent: solved.clockPercent,
      clockMode,
      clockSummary: solved.clockSummary,
      somersloops: solved.loops,
      totalSomersloops: solved.totalLoops,
      maxSomersloops,
      powerMult: solved.powerMult,
      outMult: solved.outMult,
      powerPerUnit: avgBase,
      peakPowerPerUnit: peakBase,
      totalPower,
      peakPower,
      shards: solved.shards,
      inputs: opts.inputs || {},
      outputs: opts.outputs || {},
      note: opts.note || null,
      isRecycled: !!opts.isRecycled,
      isGenerator,
      isSink,
      hasOverride
    };
  }

  /**
   * Computes map resource limit usage for a map of raw resource rates (/min).
   */
  function buildResourceMapUsage(rawRates) {
    const limits = gd.WORLD_RESOURCE_LIMITS || {};
    const usage = {};
    for (const [item, rate] of Object.entries(rawRates || {})) {
      if (!rate || rate <= 1e-9) continue;
      if (limits[item] === undefined) continue;
      const limit = limits[item];
      usage[item] = {
        rate,
        limit,
        percent: limit > 0 ? (rate / limit) * 100 : 0
      };
    }
    return usage;
  }

  /**
   * Builds a unified node-edge graphModel from a power calculation result.
   */
  function buildPowerGraphModel(graphId, inputItem, nodeSummary, steps) {
    const nodes = [];
    const edges = [];
    const nodeIds = new Set();

    const extractId = `extract_${inputItem}`;
    const totalExtracted = nodeSummary.effectiveTotal || 0;
    if (totalExtracted > 1e-9) {
      nodes.push({
        id: extractId,
        stage: 'extraction',
        kind: 'source',
        title: inputItem,
        subtitle: nodeSummary.details && nodeSummary.details[0] ? nodeSummary.details[0].building : 'miner',
        building: inputItem === 'crude_oil' ? 'oil_extractor' : 'miner',
        recipeId: null,
        exactCount: nodeSummary.count,
        totalCount: nodeSummary.count,
        clockSummary: `${nodeSummary.count}×`,
        clockPercent: 100,
        clockMode: 'standard',
        somersloops: 0,
        maxSomersloops: 0,
        shards: nodeSummary.totalShards,
        powerMW: nodeSummary.totalPower,
        peakPowerMW: nodeSummary.totalPower,
        isGenerator: false,
        isRecycled: false,
        overridable: false,
        hasOverride: false,
        inputs: [],
        outputs: [{ item: inputItem, rate: totalExtracted }]
      });
      nodeIds.add(extractId);
    }

    for (const s of steps) {
      const kind = s.isSink ? 'sink' : s.isGenerator ? 'generator' : 'machine';
      nodes.push({
        id: s.id,
        stage: s.stage,
        kind,
        title: s.labelKey || s.id,
        subtitle: s.building,
        building: s.building,
        recipeId: s.recipeId || s.id,
        exactCount: s.exactCount,
        totalCount: s.totalCount,
        clockSummary: s.clockSummary,
        clockPercent: s.clockPercent,
        clockMode: s.clockMode,
        somersloops: s.somersloops || 0,
        maxSomersloops: s.maxSomersloops || 0,
        shards: s.shards || 0,
        powerMW: s.isGenerator ? s.totalPower : -s.totalPower,
        peakPowerMW: s.isGenerator ? s.peakPower : -s.peakPower,
        isGenerator: !!s.isGenerator,
        isRecycled: !!s.isRecycled,
        overridable: !s.isSink,
        hasOverride: !!s.hasOverride,
        inputs: Object.entries(s.inputs || {}).filter(([, r]) => r > 1e-9).map(([item, rate]) => ({ item, rate })),
        outputs: Object.entries(s.outputs || {}).filter(([, r]) => r > 1e-9).map(([item, rate]) => ({ item, rate }))
      });
      nodeIds.add(s.id);
    }

    // Build item -> producer list map
    const producers = {};
    for (const n of nodes) {
      for (const out of n.outputs) {
        if (!producers[out.item]) producers[out.item] = [];
        producers[out.item].push({ nodeId: n.id, rate: out.rate, remaining: out.rate, isRecycled: n.isRecycled });
      }
    }

    let edgeSeq = 0;
    for (const consumer of nodes) {
      for (const inp of consumer.inputs) {
        const list = producers[inp.item];
        if (!list || !list.length) continue;

        let need = inp.rate;
        // Prefer recycled / internal producers first when item is recycled fluid/waste
        const ordered = list.slice().sort((a, b) => {
          const aSelf = a.nodeId === consumer.id ? 1 : 0;
          const bSelf = b.nodeId === consumer.id ? 1 : 0;
          if (aSelf !== bSelf) return bSelf - aSelf;
          return (b.isRecycled ? 1 : 0) - (a.isRecycled ? 1 : 0);
        });

        for (const prod of ordered) {
          if (need <= 1e-6) break;
          if (prod.remaining <= 1e-6) continue;
          if (!nodeIds.has(prod.nodeId) || !nodeIds.has(consumer.id)) continue;
          const flow = Math.min(need, prod.remaining);
          prod.remaining -= flow;
          need -= flow;
          const isSelfLoop = prod.nodeId === consumer.id;
          edges.push({
            id: `e_${edgeSeq++}`,
            from: prod.nodeId,
            to: consumer.id,
            item: inp.item,
            rate: flow,
            isFluid: gd.FLUIDS.has(inp.item),
            isRadioactive: RADIOACTIVE_ITEMS.has(inp.item),
            isRecycled: isSelfLoop || (prod.isRecycled && (inp.item === 'sulfuric_acid' || inp.item === 'water' || inp.item === 'dark_matter_residue'))
          });
        }
      }
    }

    return { graphId, nodes, edges };
  }

  function finalizeResult(base, ctx) {
    const steps = base.steps || [];
    const nodeSummary = base.nodeSummary;
    const factorySelfPower = steps
      .filter((s) => !s.isGenerator)
      .reduce((acc, s) => acc + s.totalPower, 0);
    const factoryPeakPower = steps
      .filter((s) => !s.isGenerator)
      .reduce((acc, s) => acc + (s.peakPower !== undefined ? s.peakPower : s.totalPower), 0);
    const totalSelfPower = nodeSummary.totalPower + factorySelfPower;
    const totalPeakSelfPower = nodeSummary.totalPower + factoryPeakPower;
    const netMW = base.grossMW - totalSelfPower;
    const peakMW = totalPeakSelfPower;
    const avgMW = totalSelfPower;
    const recommendedBatteries = peakMW > avgMW + 1e-3
      ? Math.ceil((peakMW - avgMW) / 100)
      : 0;

    const totalBuildings = nodeSummary.count + steps.reduce((acc, s) => acc + s.totalCount, 0);
    const totalShards = nodeSummary.totalShards + steps.reduce((acc, s) => acc + s.shards, 0);
    const totalSomersloops = steps.reduce((acc, s) => acc + (s.totalSomersloops || 0), 0);

    let sinkPointsPerMin = 0;
    for (const [item, rate] of Object.entries(base.sunk || {})) {
      sinkPointsPerMin += rate * ((gd.SINK_POINTS && gd.SINK_POINTS[item]) || 0);
    }

    const constructionCosts = gd.calcConstructionCosts(steps, nodeSummary);

    // Aggregate raw resource map usage (primary input + expanded supplies)
    const rawTotals = {};
    if (base.totalInput > 1e-9) {
      addToMap(rawTotals, base.inputItem, base.totalInput);
    }
    const expanded = expandToRawResources(base.supplies || {});
    for (const [item, rate] of Object.entries(expanded.raw || {})) {
      addToMap(rawTotals, item, rate);
    }
    const resourceMapUsage = buildResourceMapUsage(rawTotals);

    const graphId = base.powerType === 'fuel'
      ? 'power_fuel'
      : base.powerType === 'coal'
        ? 'power_coal'
        : 'power_nuclear';
    const graphModel = buildPowerGraphModel(graphId, base.inputItem, nodeSummary, steps);

    return Object.assign({}, base, {
      selfPowerMW: totalSelfPower,
      extractorPowerMW: nodeSummary.totalPower,
      factoryPowerMW: factorySelfPower,
      netMW,
      avgMW,
      peakMW,
      recommendedBatteries,
      sinkPointsPerMin,
      constructionCosts,
      resourceMapUsage,
      totalBuildings,
      totalShards,
      totalSomersloops,
      clockMode: (ctx && ctx.clockMode) || 'standard',
      customClock: (ctx && ctx.customClock) || 100,
      graphModel
    });
  }

  /**
   * Calculates extraction rates, caps, power draw, and shards for a list of resource nodes.
   */
  function calculateNodes(nodes, powerType) {
    let rawTotal = 0;
    let effectiveTotal = 0;
    let totalPower = 0;
    let totalShards = 0;
    let anyCapped = false;

    const details = (nodes || []).map((node) => {
      const purity = node.purity || 'normal';
      const clock = Math.max(1, Math.min(250, Number(node.clock) || 100));
      let baseRate = 0;
      let basePower = 0;
      let cap = Infinity;
      let building = 'miner';

      if (powerType === 'fuel') {
        baseRate = gd.OIL_EXTRACTOR[purity] || 120;
        basePower = gd.OIL_EXTRACTOR.power;
        cap = (gd.PIPES[node.pipe || 'mk2'] || gd.PIPES.mk2).cap;
        building = 'oil_extractor';
      } else {
        const miner = gd.MINERS[node.miner || 'mk3'] || gd.MINERS.mk3;
        baseRate = miner[purity] || miner.normal;
        basePower = miner.power;
        cap = (gd.BELTS[node.belt || 'mk6'] || gd.BELTS.mk6).cap;
        building = 'miner';
      }

      const rawRate = baseRate * (clock / 100);
      const effectiveRate = Math.min(rawRate, cap);
      const isCapped = rawRate > cap + 1e-9;
      const power = gd.calcOverclockPower(basePower, clock);
      const shards = gd.calcPowerShards(clock);

      rawTotal += rawRate;
      effectiveTotal += effectiveRate;
      totalPower += power;
      totalShards += shards;
      if (isCapped) anyCapped = true;

      return {
        ...node,
        building,
        clock,
        rawRate,
        effectiveRate,
        cap,
        isCapped,
        power,
        shards
      };
    });

    return {
      details,
      rawTotal,
      effectiveTotal,
      totalPower,
      totalShards,
      anyCapped,
      count: details.length
    };
  }

  /**
   * Computes nuclear power plant chain (Uranium -> optional Plutonium Sink/Burn -> optional Ficsonium Loop).
   */
  function calculateNuclear(config) {
    const PR = gd.POWER_RECIPES;
    const ctx = {
      clockMode: config.clockMode || 'standard',
      customClock: Number(config.customClock) || 100,
      overrides: config.overrides || {},
      logistics: config.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' }
    };
    const nodeSummary = calculateNodes(config.nodes, 'nuclear');
    const totalUranium = nodeSummary.effectiveTotal;
    const cellRecipeKey = config.uraniumCellRecipe === 'alt' ? 'encased_uranium_cell_alt' : 'encased_uranium_cell_std';
    const rodRecipeKey = config.uraniumRodRecipe === 'alt' ? 'uranium_fuel_rod_alt' : 'uranium_fuel_rod_std';
    const wasteStrategy = config.wasteStrategy || 'store'; // store | sink | burn | ficsonium
    const plutCellKey = config.plutoniumCellRecipe === 'alt' ? 'encased_plutonium_cell_alt' : 'encased_plutonium_cell_std';
    const plutRodKey = config.plutoniumRodRecipe === 'alt' ? 'plutonium_fuel_rod_alt' : 'plutonium_fuel_rod_std';
    const genClock = Math.max(1, Math.min(250, Number(config.genClock) || 100));

    const steps = [];
    const supplies = {};
    const recycledNotes = {};
    const byproducts = {};
    const waste = {};
    const sunk = {};
    const flowStages = [];

    if (totalUranium <= 1e-9) {
      return buildEmptyResult('nuclear', nodeSummary, genClock);
    }

    let grossSulfuricAcid = 0;
    let recycledSulfuricAcid = 0;
    let grossNitricAcid = 0;
    let grossWater = 0;
    let recycledWater = 0;
    let grossDmr = 0;
    let recycledDmr = 0;

    // 1. Extraction stage
    flowStages.push({
      key: 'extraction',
      cards: [{
        titleKey: 'uranium',
        building: 'miner',
        count: nodeSummary.count,
        power: nodeSummary.totalPower,
        inputs: {},
        outputs: { uranium: totalUranium }
      }]
    });

    // 2. Uranium Cells
    const cellRecipe = PR[cellRecipeKey];
    const cellMachines = totalUranium / cellRecipe.inputs.uranium;
    const uraniumCells = cellMachines * cellRecipe.outputs.encased_uranium_cell;

    const cellInputs = {};
    const cellOutputs = { encased_uranium_cell: uraniumCells };
    for (const [item, rate] of Object.entries(cellRecipe.inputs)) {
      cellInputs[item] = cellMachines * rate;
      if (item === 'uranium') continue;
      if (item === 'sulfuric_acid') {
        grossSulfuricAcid += cellMachines * rate;
      } else {
        addToMap(supplies, item, cellMachines * rate);
      }
    }
    if (cellRecipe.outputs.sulfuric_acid) {
      const rec = cellMachines * cellRecipe.outputs.sulfuric_acid;
      recycledSulfuricAcid += rec;
      cellOutputs.sulfuric_acid = rec;
      recycledNotes.sulfuric_acid = (recycledNotes.sulfuric_acid || 0) + rec;
    }

    steps.push(makeMachineStep({
      id: cellRecipeKey,
      stage: 'cells',
      building: cellRecipe.building,
      labelKey: cellRecipeKey,
      exactCount: cellMachines,
      powerPerUnit: cellRecipe.power,
      inputs: cellInputs,
      outputs: cellOutputs,
      isRecycled: !!cellRecipe.outputs.sulfuric_acid
    }, ctx));

    // 3. Uranium Fuel Rods
    const rodRecipe = PR[rodRecipeKey];
    const rodMachines = uraniumCells / rodRecipe.inputs.encased_uranium_cell;
    const uraniumRods = rodMachines * rodRecipe.outputs.uranium_fuel_rod;
    const rodInputs = {};
    for (const [item, rate] of Object.entries(rodRecipe.inputs)) {
      rodInputs[item] = rodMachines * rate;
      if (item === 'encased_uranium_cell') continue;
      addToMap(supplies, item, rodMachines * rate);
    }

    steps.push(makeMachineStep({
      id: rodRecipeKey,
      stage: 'rods',
      building: rodRecipe.building,
      labelKey: rodRecipeKey,
      exactCount: rodMachines,
      powerPerUnit: rodRecipe.power,
      inputs: rodInputs,
      outputs: { uranium_fuel_rod: uraniumRods }
    }, ctx));

    // 4. Uranium Nuclear Reactors
    const uBurnPerReactor = PR.nuclear_uranium.burnRate * (genClock / 100);
    const uPowerPerReactor = PR.nuclear_uranium.powerOut * (genClock / 100);
    const uWaterPerReactor = PR.nuclear_uranium.water * (genClock / 100);
    const uReactors = uraniumRods / uBurnPerReactor;
    const uGrossMW = uReactors * uPowerPerReactor;
    const uWater = uReactors * uWaterPerReactor;
    const uraniumWaste = uReactors * PR.nuclear_uranium.wasteOut * (genClock / 100);
    grossWater += uWater;

    const uReactorStep = makeMachineStep({
      id: 'nuclear_uranium',
      stage: 'reactors',
      building: 'nuclear_power_plant',
      labelKey: 'uranium_fuel_rod',
      exactCount: uReactors,
      clock: genClock,
      powerPerUnit: uPowerPerReactor,
      isGenerator: true,
      inputs: { uranium_fuel_rod: uraniumRods, water: uWater },
      outputs: { uranium_waste: uraniumWaste }
    }, ctx);
    steps.push(uReactorStep);

    let grossMW = uGrossMW;
    let totalReactorsExact = uReactors;
    let totalReactorsCount = uReactorStep.totalCount;
    let totalReactorShards = uReactorStep.shards;
    const recyclingCards = [];
    const plutoniumCards = [];
    const ficsoniumCards = [];

    // 5. Optional Plutonium Reprocessing
    let plutoniumRods = 0;
    let plutoniumWaste = 0;
    let ficsoniumRods = 0;
    let pReactors = 0;
    let fReactors = 0;

    if (wasteStrategy !== 'store') {
      let nfuMachines = 0;
      let nfuOutput = 0;
      let pelletMachines = 0;
      let pelletOutput = 0;
      let pCellMachines = 0;
      let pCellOutput = 0;

      if (wasteStrategy === 'burn' || wasteStrategy === 'sink' || wasteStrategy === 'ficsonium') {
        if (plutCellKey === 'encased_plutonium_cell_std') {
          const nfuWaste = uraniumWaste * 0.75;
          const pelletWaste = uraniumWaste * 0.25;

          nfuMachines = nfuWaste / PR.non_fissile_uranium.inputs.uranium_waste;
          nfuOutput = nfuMachines * PR.non_fissile_uranium.outputs.non_fissile_uranium;
          const nfuWaterOut = nfuMachines * PR.non_fissile_uranium.outputs.water;
          const nfuSilica = nfuMachines * PR.non_fissile_uranium.inputs.silica;
          const nfuNitric = nfuMachines * PR.non_fissile_uranium.inputs.nitric_acid;
          const nfuSulfuric = nfuMachines * PR.non_fissile_uranium.inputs.sulfuric_acid;

          addToMap(supplies, 'silica', nfuSilica);
          grossNitricAcid += nfuNitric;
          grossSulfuricAcid += nfuSulfuric;
          recycledWater += nfuWaterOut;
          recycledNotes.water = (recycledNotes.water || 0) + nfuWaterOut;

          steps.push(makeMachineStep({
            id: 'non_fissile_uranium',
            stage: 'recycling',
            building: PR.non_fissile_uranium.building,
            exactCount: nfuMachines,
            powerPerUnit: PR.non_fissile_uranium.power,
            inputs: { uranium_waste: nfuWaste, silica: nfuSilica, nitric_acid: nfuNitric, sulfuric_acid: nfuSulfuric },
            outputs: { non_fissile_uranium: nfuOutput, water: nfuWaterOut },
            isRecycled: true
          }, ctx));
          recyclingCards.push({
            titleKey: 'non_fissile_uranium',
            building: 'blender',
            count: nfuMachines,
            power: nfuMachines * PR.non_fissile_uranium.power,
            inputs: { uranium_waste: nfuWaste, silica: nfuSilica, nitric_acid: nfuNitric, sulfuric_acid: nfuSulfuric },
            outputs: { non_fissile_uranium: nfuOutput, water: nfuWaterOut },
            isRecycled: true
          });

          pelletMachines = pelletWaste / PR.plutonium_pellet.inputs.uranium_waste;
          pelletOutput = pelletMachines * PR.plutonium_pellet.outputs.plutonium_pellet;

          steps.push(makeMachineStep({
            id: 'plutonium_pellet',
            stage: 'recycling',
            building: PR.plutonium_pellet.building,
            exactCount: pelletMachines,
            powerPerUnit: PR.plutonium_pellet.power,
            peakPowerPerUnit: PR.plutonium_pellet.peakPower,
            inputs: { non_fissile_uranium: nfuOutput, uranium_waste: pelletWaste },
            outputs: { plutonium_pellet: pelletOutput }
          }, ctx));
          recyclingCards.push({
            titleKey: 'plutonium_pellet',
            building: 'particle_accelerator',
            count: pelletMachines,
            power: pelletMachines * PR.plutonium_pellet.power,
            inputs: { non_fissile_uranium: nfuOutput, uranium_waste: pelletWaste },
            outputs: { plutonium_pellet: pelletOutput }
          });

          pCellMachines = pelletOutput / PR.encased_plutonium_cell_std.inputs.plutonium_pellet;
          pCellOutput = pCellMachines * PR.encased_plutonium_cell_std.outputs.encased_plutonium_cell;
          const pCellConcrete = pCellMachines * PR.encased_plutonium_cell_std.inputs.concrete;
          addToMap(supplies, 'concrete', pCellConcrete);

          steps.push(makeMachineStep({
            id: 'encased_plutonium_cell_std',
            stage: 'plutonium',
            building: PR.encased_plutonium_cell_std.building,
            exactCount: pCellMachines,
            powerPerUnit: PR.encased_plutonium_cell_std.power,
            inputs: { plutonium_pellet: pelletOutput, concrete: pCellConcrete },
            outputs: { encased_plutonium_cell: pCellOutput }
          }, ctx));
          plutoniumCards.push({
            titleKey: 'encased_plutonium_cell',
            building: 'assembler',
            count: pCellMachines,
            power: pCellMachines * PR.encased_plutonium_cell_std.power,
            inputs: { plutonium_pellet: pelletOutput, concrete: pCellConcrete },
            outputs: { encased_plutonium_cell: pCellOutput }
          });
        } else {
          nfuMachines = uraniumWaste / PR.non_fissile_uranium.inputs.uranium_waste;
          nfuOutput = nfuMachines * PR.non_fissile_uranium.outputs.non_fissile_uranium;
          const nfuWaterOut = nfuMachines * PR.non_fissile_uranium.outputs.water;
          const nfuSilica = nfuMachines * PR.non_fissile_uranium.inputs.silica;
          const nfuNitric = nfuMachines * PR.non_fissile_uranium.inputs.nitric_acid;
          const nfuSulfuric = nfuMachines * PR.non_fissile_uranium.inputs.sulfuric_acid;

          addToMap(supplies, 'silica', nfuSilica);
          grossNitricAcid += nfuNitric;
          grossSulfuricAcid += nfuSulfuric;
          recycledWater += nfuWaterOut;
          recycledNotes.water = (recycledNotes.water || 0) + nfuWaterOut;

          steps.push(makeMachineStep({
            id: 'non_fissile_uranium',
            stage: 'recycling',
            building: PR.non_fissile_uranium.building,
            exactCount: nfuMachines,
            powerPerUnit: PR.non_fissile_uranium.power,
            inputs: { uranium_waste: uraniumWaste, silica: nfuSilica, nitric_acid: nfuNitric, sulfuric_acid: nfuSulfuric },
            outputs: { non_fissile_uranium: nfuOutput, water: nfuWaterOut },
            isRecycled: true
          }, ctx));
          recyclingCards.push({
            titleKey: 'non_fissile_uranium',
            building: 'blender',
            count: nfuMachines,
            power: nfuMachines * PR.non_fissile_uranium.power,
            inputs: { uranium_waste: uraniumWaste, silica: nfuSilica, nitric_acid: nfuNitric, sulfuric_acid: nfuSulfuric },
            outputs: { non_fissile_uranium: nfuOutput, water: nfuWaterOut },
            isRecycled: true
          });

          pCellMachines = nfuOutput / PR.encased_plutonium_cell_alt.inputs.non_fissile_uranium;
          pCellOutput = pCellMachines * PR.encased_plutonium_cell_alt.outputs.encased_plutonium_cell;
          const pCellCasing = pCellMachines * PR.encased_plutonium_cell_alt.inputs.aluminum_casing;
          addToMap(supplies, 'aluminum_casing', pCellCasing);

          steps.push(makeMachineStep({
            id: 'encased_plutonium_cell_alt',
            stage: 'plutonium',
            building: PR.encased_plutonium_cell_alt.building,
            exactCount: pCellMachines,
            powerPerUnit: PR.encased_plutonium_cell_alt.power,
            peakPowerPerUnit: PR.encased_plutonium_cell_alt.peakPower,
            inputs: { non_fissile_uranium: nfuOutput, aluminum_casing: pCellCasing },
            outputs: { encased_plutonium_cell: pCellOutput }
          }, ctx));
          plutoniumCards.push({
            titleKey: 'encased_plutonium_cell',
            building: 'particle_accelerator',
            count: pCellMachines,
            power: pCellMachines * PR.encased_plutonium_cell_alt.power,
            inputs: { non_fissile_uranium: nfuOutput, aluminum_casing: pCellCasing },
            outputs: { encased_plutonium_cell: pCellOutput }
          });
        }

        // Plutonium Fuel Rods
        const pRodRecipe = PR[plutRodKey];
        const pRodMachines = pCellOutput / pRodRecipe.inputs.encased_plutonium_cell;
        plutoniumRods = pRodMachines * pRodRecipe.outputs.plutonium_fuel_rod;
        const pRodInputs = {};
        for (const [item, rate] of Object.entries(pRodRecipe.inputs)) {
          pRodInputs[item] = pRodMachines * rate;
          if (item === 'encased_plutonium_cell') continue;
          addToMap(supplies, item, pRodMachines * rate);
        }

        steps.push(makeMachineStep({
          id: plutRodKey,
          stage: 'plutonium',
          building: pRodRecipe.building,
          exactCount: pRodMachines,
          powerPerUnit: pRodRecipe.power,
          inputs: pRodInputs,
          outputs: { plutonium_fuel_rod: plutoniumRods }
        }, ctx));
        plutoniumCards.push({
          titleKey: 'plutonium_fuel_rod',
          building: pRodRecipe.building,
          count: pRodMachines,
          power: pRodMachines * pRodRecipe.power,
          inputs: pRodInputs,
          outputs: { plutonium_fuel_rod: plutoniumRods }
        });

        if (wasteStrategy === 'sink') {
          sunk.plutonium_fuel_rod = plutoniumRods;
          steps.push(makeMachineStep({
            id: 'awesome_sink',
            stage: 'sink',
            building: 'awesome_sink',
            exactCount: 1,
            powerPerUnit: gd.BUILDINGS.awesome_sink.power,
            inputs: { plutonium_fuel_rod: plutoniumRods },
            outputs: {},
            isSink: true
          }, ctx));
          plutoniumCards.push({
            titleKey: 'awesome_sink',
            building: 'awesome_sink',
            count: 1,
            power: gd.BUILDINGS.awesome_sink.power,
            inputs: { plutonium_fuel_rod: plutoniumRods },
            outputs: {},
            isSink: true
          });
        } else {
          const pBurnPerReactor = PR.nuclear_plutonium.burnRate * (genClock / 100);
          const pPowerPerReactor = PR.nuclear_plutonium.powerOut * (genClock / 100);
          const pWaterPerReactor = PR.nuclear_plutonium.water * (genClock / 100);
          pReactors = plutoniumRods / pBurnPerReactor;
          const pGrossMW = pReactors * pPowerPerReactor;
          const pWater = pReactors * pWaterPerReactor;
          plutoniumWaste = pReactors * PR.nuclear_plutonium.wasteOut * (genClock / 100);
          grossWater += pWater;
          grossMW += pGrossMW;

          const pReactorStep = makeMachineStep({
            id: 'nuclear_plutonium',
            stage: 'reactors',
            building: 'nuclear_power_plant',
            labelKey: 'plutonium_fuel_rod',
            exactCount: pReactors,
            clock: genClock,
            powerPerUnit: pPowerPerReactor,
            isGenerator: true,
            inputs: { plutonium_fuel_rod: plutoniumRods, water: pWater },
            outputs: { plutonium_waste: plutoniumWaste }
          }, ctx);
          steps.push(pReactorStep);
          totalReactorsExact += pReactors;
          totalReactorsCount += pReactorStep.totalCount;
          totalReactorShards += pReactorStep.shards;

          if (wasteStrategy === 'burn') {
            waste.plutonium_waste = plutoniumWaste;
          } else if (wasteStrategy === 'ficsonium') {
            const ficMachines = plutoniumWaste / PR.ficsonium.inputs.plutonium_waste;
            const ficOutput = ficMachines * PR.ficsonium.outputs.ficsonium;
            const ficSingularity = ficMachines * PR.ficsonium.inputs.singularity_cell;
            const ficDmr = ficMachines * PR.ficsonium.inputs.dark_matter_residue;
            addToMap(supplies, 'singularity_cell', ficSingularity);
            grossDmr += ficDmr;

            steps.push(makeMachineStep({
              id: 'ficsonium',
              stage: 'ficsonium',
              building: PR.ficsonium.building,
              exactCount: ficMachines,
              powerPerUnit: PR.ficsonium.power,
              peakPowerPerUnit: PR.ficsonium.peakPower,
              inputs: { plutonium_waste: plutoniumWaste, singularity_cell: ficSingularity, dark_matter_residue: ficDmr },
              outputs: { ficsonium: ficOutput }
            }, ctx));
            ficsoniumCards.push({
              titleKey: 'ficsonium',
              building: 'particle_accelerator',
              count: ficMachines,
              power: ficMachines * PR.ficsonium.power,
              inputs: { plutonium_waste: plutoniumWaste, singularity_cell: ficSingularity, dark_matter_residue: ficDmr },
              outputs: { ficsonium: ficOutput }
            });

            const fRodMachines = ficOutput / PR.ficsonium_fuel_rod.inputs.ficsonium;
            ficsoniumRods = fRodMachines * PR.ficsonium_fuel_rod.outputs.ficsonium_fuel_rod;
            const fRodEcr = fRodMachines * PR.ficsonium_fuel_rod.inputs.electromagnetic_control_rod;
            const fRodTrigon = fRodMachines * PR.ficsonium_fuel_rod.inputs.ficsite_trigon;
            const fRodEpm = fRodMachines * PR.ficsonium_fuel_rod.inputs.excited_photonic_matter;
            const fRodDmrOut = fRodMachines * PR.ficsonium_fuel_rod.outputs.dark_matter_residue;

            addToMap(supplies, 'electromagnetic_control_rod', fRodEcr);
            addToMap(supplies, 'ficsite_trigon', fRodTrigon);
            addToMap(supplies, 'excited_photonic_matter', fRodEpm);
            recycledDmr += fRodDmrOut;
            recycledNotes.dark_matter_residue = (recycledNotes.dark_matter_residue || 0) + fRodDmrOut;

            steps.push(makeMachineStep({
              id: 'ficsonium_fuel_rod',
              stage: 'ficsonium',
              building: PR.ficsonium_fuel_rod.building,
              exactCount: fRodMachines,
              powerPerUnit: PR.ficsonium_fuel_rod.power,
              peakPowerPerUnit: PR.ficsonium_fuel_rod.peakPower,
              inputs: { ficsonium: ficOutput, electromagnetic_control_rod: fRodEcr, ficsite_trigon: fRodTrigon, excited_photonic_matter: fRodEpm },
              outputs: { ficsonium_fuel_rod: ficsoniumRods, dark_matter_residue: fRodDmrOut },
              isRecycled: true
            }, ctx));
            ficsoniumCards.push({
              titleKey: 'ficsonium_fuel_rod',
              building: 'quantum_encoder',
              count: fRodMachines,
              power: fRodMachines * PR.ficsonium_fuel_rod.power,
              inputs: { ficsonium: ficOutput, electromagnetic_control_rod: fRodEcr, ficsite_trigon: fRodTrigon, excited_photonic_matter: fRodEpm },
              outputs: { ficsonium_fuel_rod: ficsoniumRods, dark_matter_residue: fRodDmrOut },
              isRecycled: true
            });

            const fBurnPerReactor = PR.nuclear_ficsonium.burnRate * (genClock / 100);
            const fPowerPerReactor = PR.nuclear_ficsonium.powerOut * (genClock / 100);
            const fWaterPerReactor = PR.nuclear_ficsonium.water * (genClock / 100);
            fReactors = ficsoniumRods / fBurnPerReactor;
            const fGrossMW = fReactors * fPowerPerReactor;
            const fWater = fReactors * fWaterPerReactor;
            grossWater += fWater;
            grossMW += fGrossMW;

            const fReactorStep = makeMachineStep({
              id: 'nuclear_ficsonium',
              stage: 'reactors',
              building: 'nuclear_power_plant',
              labelKey: 'ficsonium_fuel_rod',
              exactCount: fReactors,
              clock: genClock,
              powerPerUnit: fPowerPerReactor,
              isGenerator: true,
              inputs: { ficsonium_fuel_rod: ficsoniumRods, water: fWater },
              outputs: {}
            }, ctx);
            steps.push(fReactorStep);
            totalReactorsExact += fReactors;
            totalReactorsCount += fReactorStep.totalCount;
            totalReactorShards += fReactorStep.shards;
          }
        }
      }
    } else {
      waste.uranium_waste = uraniumWaste;
    }

    // Net Dark Matter Residue supplier
    const netDmr = Math.max(0, grossDmr - recycledDmr);
    if (netDmr > 1e-9) {
      addToMap(supplies, 'dark_matter_residue', netDmr);
    }

    // Acid synthesis (after recycling offsets!)
    const acidCards = [];
    const netSulfuricAcid = Math.max(0, grossSulfuricAcid - recycledSulfuricAcid);
    if (netSulfuricAcid > 1e-9) {
      const saMachines = netSulfuricAcid / PR.sulfuric_acid.outputs.sulfuric_acid;
      const saSulfur = saMachines * PR.sulfuric_acid.inputs.sulfur;
      const saWater = saMachines * PR.sulfuric_acid.inputs.water;
      addToMap(supplies, 'sulfur', saSulfur);
      grossWater += saWater;

      steps.unshift(makeMachineStep({
        id: 'sulfuric_acid',
        stage: 'acid',
        building: PR.sulfuric_acid.building,
        exactCount: saMachines,
        powerPerUnit: PR.sulfuric_acid.power,
        inputs: { sulfur: saSulfur, water: saWater },
        outputs: { sulfuric_acid: netSulfuricAcid }
      }, ctx));
      acidCards.push({
        titleKey: 'sulfuric_acid',
        building: 'refinery',
        count: saMachines,
        power: saMachines * PR.sulfuric_acid.power,
        inputs: { sulfur: saSulfur, water: saWater },
        outputs: { sulfuric_acid: netSulfuricAcid }
      });
    }

    if (grossNitricAcid > 1e-9) {
      const naMachines = grossNitricAcid / PR.nitric_acid.outputs.nitric_acid;
      const naNitro = naMachines * PR.nitric_acid.inputs.nitrogen_gas;
      const naWater = naMachines * PR.nitric_acid.inputs.water;
      const naPlates = naMachines * PR.nitric_acid.inputs.iron_plate;
      addToMap(supplies, 'nitrogen_gas', naNitro);
      addToMap(supplies, 'iron_plate', naPlates);
      grossWater += naWater;

      steps.unshift(makeMachineStep({
        id: 'nitric_acid',
        stage: 'acid',
        building: PR.nitric_acid.building,
        exactCount: naMachines,
        powerPerUnit: PR.nitric_acid.power,
        inputs: { nitrogen_gas: naNitro, water: naWater, iron_plate: naPlates },
        outputs: { nitric_acid: grossNitricAcid }
      }, ctx));
      acidCards.push({
        titleKey: 'nitric_acid',
        building: 'blender',
        count: naMachines,
        power: naMachines * PR.nitric_acid.power,
        inputs: { nitrogen_gas: naNitro, water: naWater, iron_plate: naPlates },
        outputs: { nitric_acid: grossNitricAcid }
      });
    }

    // Water Extractors (after recycled water offset from NFU)
    const netWater = Math.max(0, grossWater - recycledWater);
    const waterExtractorsExact = netWater / gd.WATER_EXTRACTOR.rate;
    const waterExtractorStep = makeMachineStep({
      id: 'water_extractor',
      stage: 'acid',
      building: 'water_extractor',
      exactCount: waterExtractorsExact,
      powerPerUnit: gd.WATER_EXTRACTOR.power,
      inputs: {},
      outputs: { water: netWater }
    }, ctx);
    if (netWater > 1e-9) {
      steps.push(waterExtractorStep);
    }

    // Flow stages
    if (acidCards.length) flowStages.push({ key: 'acid', cards: acidCards });
    flowStages.push({
      key: 'cells',
      cards: [{
        titleKey: 'encased_uranium_cell',
        building: cellRecipe.building,
        count: cellMachines,
        power: cellMachines * cellRecipe.power,
        inputs: cellInputs,
        outputs: cellOutputs,
        isRecycled: !!cellRecipe.outputs.sulfuric_acid
      }]
    });
    flowStages.push({
      key: 'rods',
      cards: [{
        titleKey: 'uranium_fuel_rod',
        building: rodRecipe.building,
        count: rodMachines,
        power: rodMachines * rodRecipe.power,
        inputs: rodInputs,
        outputs: { uranium_fuel_rod: uraniumRods }
      }]
    });
    const reactorCards = [{
      titleKey: 'nuclear_power_plant',
      subItem: 'uranium_fuel_rod',
      building: 'nuclear_power_plant',
      count: uReactors,
      power: uGrossMW,
      isGenerator: true,
      inputs: { uranium_fuel_rod: uraniumRods, water: uWater },
      outputs: { uranium_waste: uraniumWaste }
    }];
    if (pReactors > 1e-9) {
      reactorCards.push({
        titleKey: 'nuclear_power_plant',
        subItem: 'plutonium_fuel_rod',
        building: 'nuclear_power_plant',
        count: pReactors,
        power: pReactors * PR.nuclear_plutonium.powerOut * (genClock / 100),
        isGenerator: true,
        inputs: { plutonium_fuel_rod: plutoniumRods, water: pReactors * PR.nuclear_plutonium.water * (genClock / 100) },
        outputs: { plutonium_waste: plutoniumWaste }
      });
    }
    if (fReactors > 1e-9) {
      reactorCards.push({
        titleKey: 'nuclear_power_plant',
        subItem: 'ficsonium_fuel_rod',
        building: 'nuclear_power_plant',
        count: fReactors,
        power: fReactors * PR.nuclear_ficsonium.powerOut * (genClock / 100),
        isGenerator: true,
        inputs: { ficsonium_fuel_rod: ficsoniumRods, water: fReactors * PR.nuclear_ficsonium.water * (genClock / 100) },
        outputs: {}
      });
    }
    flowStages.push({ key: 'reactors', cards: reactorCards });
    if (recyclingCards.length) flowStages.push({ key: 'recycling', cards: recyclingCards });
    if (plutoniumCards.length) flowStages.push({ key: 'plutonium', cards: plutoniumCards });
    if (ficsoniumCards.length) flowStages.push({ key: 'ficsonium', cards: ficsoniumCards });

    const totalWastePerMin = (waste.uranium_waste || 0) + (waste.plutonium_waste || 0);
    const storageCapacity = gd.INDUSTRIAL_STORAGE_SLOTS * gd.WASTE_STACK_SIZE;
    const storageFillMinutes = totalWastePerMin > 1e-9 ? storageCapacity / totalWastePerMin : null;

    return finalizeResult({
      powerType: 'nuclear',
      inputItem: 'uranium',
      totalInput: totalUranium,
      nodeSummary,
      genClock,
      grossMW,
      plants: {
        building: 'nuclear_power_plant',
        exactCount: totalReactorsExact,
        totalCount: totalReactorsCount,
        shards: totalReactorShards,
        breakdown: {
          uranium: uReactors,
          plutonium: pReactors,
          ficsonium: fReactors
        },
        guide: formatBuildGuide(uReactors, genClock)
      },
      water: {
        gross: grossWater,
        recycled: recycledWater,
        net: netWater,
        extractorsExact: waterExtractorsExact,
        extractorsCount: waterExtractorStep.totalCount,
        pipesMk2: Math.ceil(netWater / gd.PIPES.mk2.cap - 1e-9),
        pipesMk1: Math.ceil(netWater / gd.PIPES.mk1.cap - 1e-9)
      },
      metrics: {
        uraniumCells,
        uraniumRods,
        plutoniumRods,
        ficsoniumRods,
        uraniumWaste,
        plutoniumWaste,
        netDmr,
        netSulfuricAcid,
        recycledSulfuricAcid,
        grossNitricAcid
      },
      supplies,
      recycledNotes,
      byproducts,
      waste,
      sunk,
      storageFillMinutes,
      steps,
      flowStages,
      wasteStrategy
    }, ctx);
  }

  /**
   * Computes oil / fuel generator power chain across all 6 Satisfactory 1.0 paths.
   */
  function calculateFuel(config) {
    const PR = gd.POWER_RECIPES;
    const ctx = {
      clockMode: config.clockMode || 'standard',
      customClock: Number(config.customClock) || 100,
      overrides: config.overrides || {},
      logistics: config.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' }
    };
    const nodeSummary = calculateNodes(config.nodes, 'fuel');
    const totalOil = nodeSummary.effectiveTotal;
    const path = config.fuelPath || 'rocket_nitro';
    const genClock = Math.max(1, Math.min(250, Number(config.genClock) || 100));

    if (totalOil <= 1e-9) {
      return buildEmptyResult('fuel', nodeSummary, genClock);
    }

    const steps = [];
    const supplies = {};
    const byproducts = {};
    const flowStages = [];
    let grossWater = 0;
    let finalFuelItem = 'fuel';
    let finalFuelAmount = 0;

    flowStages.push({
      key: 'extraction',
      cards: [{
        titleKey: 'crude_oil',
        building: 'oil_extractor',
        count: nodeSummary.count,
        power: nodeSummary.totalPower,
        inputs: {},
        outputs: { crude_oil: totalOil }
      }]
    });

    const refiningCards = [];
    const fuelCards = [];

    if (path === 'fuel_std') {
      const refMachines = totalOil / PR.fuel_std.inputs.crude_oil;
      const fuelOut = refMachines * PR.fuel_std.outputs.fuel;
      const resinOut = refMachines * PR.fuel_std.outputs.polymer_resin;
      addToMap(byproducts, 'polymer_resin', resinOut);
      finalFuelItem = 'fuel';
      finalFuelAmount = fuelOut;

      steps.push(makeMachineStep({
        id: 'fuel_std',
        stage: 'refining',
        building: 'refinery',
        exactCount: refMachines,
        powerPerUnit: PR.fuel_std.power,
        inputs: { crude_oil: totalOil },
        outputs: { fuel: fuelOut, polymer_resin: resinOut }
      }, ctx));
      refiningCards.push({
        titleKey: 'fuel',
        building: 'refinery',
        count: refMachines,
        power: refMachines * PR.fuel_std.power,
        inputs: { crude_oil: totalOil },
        outputs: { fuel: fuelOut, polymer_resin: resinOut }
      });
    } else if (path === 'fuel_diluted' || path === 'turbofuel_std' || path === 'rocket_nitro') {
      const horMachines = totalOil / PR.heavy_oil_residue.inputs.crude_oil;
      const horOut = horMachines * PR.heavy_oil_residue.outputs.heavy_oil_residue;
      const resinOut = horMachines * PR.heavy_oil_residue.outputs.polymer_resin;
      addToMap(byproducts, 'polymer_resin', resinOut);

      steps.push(makeMachineStep({
        id: 'heavy_oil_residue',
        stage: 'refining',
        building: 'refinery',
        exactCount: horMachines,
        powerPerUnit: PR.heavy_oil_residue.power,
        inputs: { crude_oil: totalOil },
        outputs: { heavy_oil_residue: horOut, polymer_resin: resinOut }
      }, ctx));
      refiningCards.push({
        titleKey: 'heavy_oil_residue',
        building: 'refinery',
        count: horMachines,
        power: horMachines * PR.heavy_oil_residue.power,
        inputs: { crude_oil: totalOil },
        outputs: { heavy_oil_residue: horOut, polymer_resin: resinOut }
      });

      const dfMachines = horOut / PR.diluted_fuel.inputs.heavy_oil_residue;
      const dfWater = dfMachines * PR.diluted_fuel.inputs.water;
      const fuelOut = dfMachines * PR.diluted_fuel.outputs.fuel;
      grossWater += dfWater;

      steps.push(makeMachineStep({
        id: 'diluted_fuel',
        stage: 'refining',
        building: 'blender',
        exactCount: dfMachines,
        powerPerUnit: PR.diluted_fuel.power,
        inputs: { heavy_oil_residue: horOut, water: dfWater },
        outputs: { fuel: fuelOut }
      }, ctx));
      refiningCards.push({
        titleKey: 'fuel',
        building: 'blender',
        count: dfMachines,
        power: dfMachines * PR.diluted_fuel.power,
        inputs: { heavy_oil_residue: horOut, water: dfWater },
        outputs: { fuel: fuelOut }
      });

      if (path === 'fuel_diluted') {
        finalFuelItem = 'fuel';
        finalFuelAmount = fuelOut;
      } else if (path === 'turbofuel_std') {
        const tfMachines = fuelOut / PR.turbofuel_std.inputs.fuel;
        const tfCompCoal = tfMachines * PR.turbofuel_std.inputs.compacted_coal;
        const tfOut = tfMachines * PR.turbofuel_std.outputs.turbofuel;

        const ccMachines = tfCompCoal / PR.compacted_coal.outputs.compacted_coal;
        const ccCoal = ccMachines * PR.compacted_coal.inputs.coal;
        const ccSulfur = ccMachines * PR.compacted_coal.inputs.sulfur;
        addToMap(supplies, 'coal', ccCoal);
        addToMap(supplies, 'sulfur', ccSulfur);

        steps.push(makeMachineStep({
          id: 'compacted_coal',
          stage: 'fuel',
          building: 'assembler',
          exactCount: ccMachines,
          powerPerUnit: PR.compacted_coal.power,
          inputs: { coal: ccCoal, sulfur: ccSulfur },
          outputs: { compacted_coal: tfCompCoal }
        }, ctx));
        steps.push(makeMachineStep({
          id: 'turbofuel_std',
          stage: 'fuel',
          building: 'refinery',
          exactCount: tfMachines,
          powerPerUnit: PR.turbofuel_std.power,
          inputs: { fuel: fuelOut, compacted_coal: tfCompCoal },
          outputs: { turbofuel: tfOut }
        }, ctx));
        fuelCards.push({
          titleKey: 'compacted_coal',
          building: 'assembler',
          count: ccMachines,
          power: ccMachines * PR.compacted_coal.power,
          inputs: { coal: ccCoal, sulfur: ccSulfur },
          outputs: { compacted_coal: tfCompCoal }
        });
        fuelCards.push({
          titleKey: 'turbofuel',
          building: 'refinery',
          count: tfMachines,
          power: tfMachines * PR.turbofuel_std.power,
          inputs: { fuel: fuelOut, compacted_coal: tfCompCoal },
          outputs: { turbofuel: tfOut }
        });

        finalFuelItem = 'turbofuel';
        finalFuelAmount = tfOut;
      } else if (path === 'rocket_nitro') {
        const nrMachines = fuelOut / PR.nitro_rocket_fuel.inputs.fuel;
        const nrNitro = nrMachines * PR.nitro_rocket_fuel.inputs.nitrogen_gas;
        const nrSulfur = nrMachines * PR.nitro_rocket_fuel.inputs.sulfur;
        const nrCoal = nrMachines * PR.nitro_rocket_fuel.inputs.coal;
        const rfOut = nrMachines * PR.nitro_rocket_fuel.outputs.rocket_fuel;
        const ccByproduct = nrMachines * PR.nitro_rocket_fuel.outputs.compacted_coal;

        addToMap(supplies, 'nitrogen_gas', nrNitro);
        addToMap(supplies, 'sulfur', nrSulfur);
        addToMap(supplies, 'coal', nrCoal);
        addToMap(byproducts, 'compacted_coal', ccByproduct);

        steps.push(makeMachineStep({
          id: 'nitro_rocket_fuel',
          stage: 'fuel',
          building: 'blender',
          exactCount: nrMachines,
          powerPerUnit: PR.nitro_rocket_fuel.power,
          inputs: { fuel: fuelOut, nitrogen_gas: nrNitro, sulfur: nrSulfur, coal: nrCoal },
          outputs: { rocket_fuel: rfOut, compacted_coal: ccByproduct }
        }, ctx));
        fuelCards.push({
          titleKey: 'rocket_fuel',
          building: 'blender',
          count: nrMachines,
          power: nrMachines * PR.nitro_rocket_fuel.power,
          inputs: { fuel: fuelOut, nitrogen_gas: nrNitro, sulfur: nrSulfur, coal: nrCoal },
          outputs: { rocket_fuel: rfOut, compacted_coal: ccByproduct }
        });

        finalFuelItem = 'rocket_fuel';
        finalFuelAmount = rfOut;
      }
    } else if (path === 'turbofuel_blend' || path === 'rocket_std') {
      const horMachines = totalOil / PR.heavy_oil_residue.inputs.crude_oil;
      const horOut = horMachines * PR.heavy_oil_residue.outputs.heavy_oil_residue;
      const resinOut = horMachines * PR.heavy_oil_residue.outputs.polymer_resin;
      addToMap(byproducts, 'polymer_resin', resinOut);

      const horDirect = horOut * (30 / 45);
      const horForFuel = horOut * (7.5 / 45);
      const horForCoke = horOut * (7.5 / 45);

      const dfMachines = horForFuel / PR.diluted_fuel.inputs.heavy_oil_residue;
      const dfWater = dfMachines * PR.diluted_fuel.inputs.water;
      const fuelOut = dfMachines * PR.diluted_fuel.outputs.fuel;
      grossWater += dfWater;

      const pcMachines = horForCoke / PR.petroleum_coke.inputs.heavy_oil_residue;
      const cokeOut = pcMachines * PR.petroleum_coke.outputs.petroleum_coke;

      const tbfMachines = horDirect / PR.turbo_blend_fuel.inputs.heavy_oil_residue;
      const tbfSulfur = tbfMachines * PR.turbo_blend_fuel.inputs.sulfur;
      const tfOut = tbfMachines * PR.turbo_blend_fuel.outputs.turbofuel;
      addToMap(supplies, 'sulfur', tbfSulfur);

      steps.push(makeMachineStep({
        id: 'heavy_oil_residue',
        stage: 'refining',
        building: 'refinery',
        exactCount: horMachines,
        powerPerUnit: PR.heavy_oil_residue.power,
        inputs: { crude_oil: totalOil },
        outputs: { heavy_oil_residue: horOut, polymer_resin: resinOut }
      }, ctx));
      steps.push(makeMachineStep({
        id: 'diluted_fuel',
        stage: 'refining',
        building: 'blender',
        exactCount: dfMachines,
        powerPerUnit: PR.diluted_fuel.power,
        inputs: { heavy_oil_residue: horForFuel, water: dfWater },
        outputs: { fuel: fuelOut }
      }, ctx));
      steps.push(makeMachineStep({
        id: 'petroleum_coke',
        stage: 'refining',
        building: 'refinery',
        exactCount: pcMachines,
        powerPerUnit: PR.petroleum_coke.power,
        inputs: { heavy_oil_residue: horForCoke },
        outputs: { petroleum_coke: cokeOut }
      }, ctx));
      steps.push(makeMachineStep({
        id: 'turbo_blend_fuel',
        stage: 'fuel',
        building: 'blender',
        exactCount: tbfMachines,
        powerPerUnit: PR.turbo_blend_fuel.power,
        inputs: { fuel: fuelOut, heavy_oil_residue: horDirect, sulfur: tbfSulfur, petroleum_coke: cokeOut },
        outputs: { turbofuel: tfOut }
      }, ctx));

      refiningCards.push({
        titleKey: 'heavy_oil_residue',
        building: 'refinery',
        count: horMachines,
        power: horMachines * PR.heavy_oil_residue.power,
        inputs: { crude_oil: totalOil },
        outputs: { heavy_oil_residue: horOut, polymer_resin: resinOut }
      });
      refiningCards.push({
        titleKey: 'fuel',
        building: 'blender',
        count: dfMachines,
        power: dfMachines * PR.diluted_fuel.power,
        inputs: { heavy_oil_residue: horForFuel, water: dfWater },
        outputs: { fuel: fuelOut }
      });
      refiningCards.push({
        titleKey: 'petroleum_coke',
        building: 'refinery',
        count: pcMachines,
        power: pcMachines * PR.petroleum_coke.power,
        inputs: { heavy_oil_residue: horForCoke },
        outputs: { petroleum_coke: cokeOut }
      });
      fuelCards.push({
        titleKey: 'turbofuel',
        building: 'blender',
        count: tbfMachines,
        power: tbfMachines * PR.turbo_blend_fuel.power,
        inputs: { fuel: fuelOut, heavy_oil_residue: horDirect, sulfur: tbfSulfur, petroleum_coke: cokeOut },
        outputs: { turbofuel: tfOut }
      });

      if (path === 'turbofuel_blend') {
        finalFuelItem = 'turbofuel';
        finalFuelAmount = tfOut;
      } else {
        const rfMachines = tfOut / PR.rocket_fuel_std.inputs.turbofuel;
        const rfNitric = rfMachines * PR.rocket_fuel_std.inputs.nitric_acid;
        const rfOut = rfMachines * PR.rocket_fuel_std.outputs.rocket_fuel;
        const ccByproduct = rfMachines * PR.rocket_fuel_std.outputs.compacted_coal;

        const naMachines = rfNitric / PR.nitric_acid.outputs.nitric_acid;
        const naNitro = naMachines * PR.nitric_acid.inputs.nitrogen_gas;
        const naWater = naMachines * PR.nitric_acid.inputs.water;
        const naPlates = naMachines * PR.nitric_acid.inputs.iron_plate;
        addToMap(supplies, 'nitrogen_gas', naNitro);
        addToMap(supplies, 'iron_plate', naPlates);
        grossWater += naWater;
        addToMap(byproducts, 'compacted_coal', ccByproduct);

        steps.push(makeMachineStep({
          id: 'nitric_acid',
          stage: 'fuel',
          building: 'blender',
          exactCount: naMachines,
          powerPerUnit: PR.nitric_acid.power,
          inputs: { nitrogen_gas: naNitro, water: naWater, iron_plate: naPlates },
          outputs: { nitric_acid: rfNitric }
        }, ctx));
        steps.push(makeMachineStep({
          id: 'rocket_fuel_std',
          stage: 'fuel',
          building: 'blender',
          exactCount: rfMachines,
          powerPerUnit: PR.rocket_fuel_std.power,
          inputs: { turbofuel: tfOut, nitric_acid: rfNitric },
          outputs: { rocket_fuel: rfOut, compacted_coal: ccByproduct }
        }, ctx));
        fuelCards.push({
          titleKey: 'nitric_acid',
          building: 'blender',
          count: naMachines,
          power: naMachines * PR.nitric_acid.power,
          inputs: { nitrogen_gas: naNitro, water: naWater, iron_plate: naPlates },
          outputs: { nitric_acid: rfNitric }
        });
        fuelCards.push({
          titleKey: 'rocket_fuel',
          building: 'blender',
          count: rfMachines,
          power: rfMachines * PR.rocket_fuel_std.power,
          inputs: { turbofuel: tfOut, nitric_acid: rfNitric },
          outputs: { rocket_fuel: rfOut, compacted_coal: ccByproduct }
        });

        finalFuelItem = 'rocket_fuel';
        finalFuelAmount = rfOut;
      }
    }

    // Water Extractors
    const waterExtractorsExact = grossWater / gd.WATER_EXTRACTOR.rate;
    const waterStep = makeMachineStep({
      id: 'water_extractor',
      stage: 'refining',
      building: 'water_extractor',
      exactCount: waterExtractorsExact,
      powerPerUnit: gd.WATER_EXTRACTOR.power,
      inputs: {},
      outputs: { water: grossWater }
    }, ctx);
    if (grossWater > 1e-9) {
      steps.push(waterStep);
    }

    // Fuel Generators
    const burnRate = PR.FUEL_BURN_RATES[finalFuelItem] * (genClock / 100);
    const powerPerGen = gd.BUILDINGS.fuel_generator.power * (genClock / 100);
    const generatorsExact = finalFuelAmount / burnRate;
    const grossMW = generatorsExact * powerPerGen;

    const genStep = makeMachineStep({
      id: 'fuel_generator',
      stage: 'reactors',
      building: 'fuel_generator',
      labelKey: finalFuelItem,
      exactCount: generatorsExact,
      clock: genClock,
      powerPerUnit: powerPerGen,
      isGenerator: true,
      inputs: { [finalFuelItem]: finalFuelAmount },
      outputs: {}
    }, ctx);
    steps.push(genStep);

    if (refiningCards.length) flowStages.push({ key: 'refining', cards: refiningCards });
    if (fuelCards.length) flowStages.push({ key: 'fuel', cards: fuelCards });
    flowStages.push({
      key: 'reactors',
      cards: [{
        titleKey: 'fuel_generator',
        subItem: finalFuelItem,
        building: 'fuel_generator',
        count: generatorsExact,
        power: grossMW,
        isGenerator: true,
        inputs: { [finalFuelItem]: finalFuelAmount },
        outputs: {}
      }]
    });

    let bonusCoal = null;
    if (byproducts.compacted_coal > 1e-9) {
      const extraGens = byproducts.compacted_coal / PR.COAL_BURN_RATES.compacted_coal;
      bonusCoal = {
        generators: extraGens,
        mw: extraGens * gd.BUILDINGS.coal_generator.power
      };
    }

    return finalizeResult({
      powerType: 'fuel',
      inputItem: 'crude_oil',
      totalInput: totalOil,
      nodeSummary,
      genClock,
      grossMW,
      fuelPath: path,
      finalFuelItem,
      finalFuelAmount,
      plants: {
        building: 'fuel_generator',
        exactCount: generatorsExact,
        totalCount: genStep.totalCount,
        shards: genStep.shards,
        guide: formatBuildGuide(generatorsExact, genClock)
      },
      water: {
        gross: grossWater,
        recycled: 0,
        net: grossWater,
        extractorsExact: waterExtractorsExact,
        extractorsCount: waterStep.totalCount,
        pipesMk2: Math.ceil(grossWater / gd.PIPES.mk2.cap - 1e-9),
        pipesMk1: Math.ceil(grossWater / gd.PIPES.mk1.cap - 1e-9)
      },
      supplies,
      recycledNotes: {},
      byproducts,
      bonusCoal,
      waste: {},
      sunk: {},
      storageFillMinutes: null,
      steps,
      flowStages
    }, ctx);
  }

  /**
   * Computes coal generator chain (Coal or Compacted Coal).
   */
  function calculateCoal(config) {
    const PR = gd.POWER_RECIPES;
    const ctx = {
      clockMode: config.clockMode || 'standard',
      customClock: Number(config.customClock) || 100,
      overrides: config.overrides || {},
      logistics: config.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' }
    };
    const nodeSummary = calculateNodes(config.nodes, 'coal');
    const totalCoal = nodeSummary.effectiveTotal;
    const path = config.coalPath || 'coal_std';
    const genClock = Math.max(1, Math.min(250, Number(config.genClock) || 100));

    if (totalCoal <= 1e-9) {
      return buildEmptyResult('coal', nodeSummary, genClock);
    }

    const steps = [];
    const supplies = {};
    const flowStages = [{
      key: 'extraction',
      cards: [{
        titleKey: 'coal',
        building: 'miner',
        count: nodeSummary.count,
        power: nodeSummary.totalPower,
        inputs: {},
        outputs: { coal: totalCoal }
      }]
    }];

    let finalFuelItem = 'coal';
    let finalFuelAmount = totalCoal;

    if (path === 'coal_compacted') {
      const ccMachines = totalCoal / PR.compacted_coal.inputs.coal;
      const ccSulfur = ccMachines * PR.compacted_coal.inputs.sulfur;
      const ccOut = ccMachines * PR.compacted_coal.outputs.compacted_coal;
      addToMap(supplies, 'sulfur', ccSulfur);

      steps.push(makeMachineStep({
        id: 'compacted_coal',
        stage: 'fuel',
        building: 'assembler',
        exactCount: ccMachines,
        powerPerUnit: PR.compacted_coal.power,
        inputs: { coal: totalCoal, sulfur: ccSulfur },
        outputs: { compacted_coal: ccOut }
      }, ctx));
      flowStages.push({
        key: 'fuel',
        cards: [{
          titleKey: 'compacted_coal',
          building: 'assembler',
          count: ccMachines,
          power: ccMachines * PR.compacted_coal.power,
          inputs: { coal: totalCoal, sulfur: ccSulfur },
          outputs: { compacted_coal: ccOut }
        }]
      });

      finalFuelItem = 'compacted_coal';
      finalFuelAmount = ccOut;
    }

    const burnRate = PR.COAL_BURN_RATES[finalFuelItem] * (genClock / 100);
    const powerPerGen = gd.BUILDINGS.coal_generator.power * (genClock / 100);
    const waterPerGen = gd.BUILDINGS.coal_generator.water * (genClock / 100);
    const gensExact = finalFuelAmount / burnRate;
    const grossMW = gensExact * powerPerGen;
    const grossWater = gensExact * waterPerGen;

    const waterExtractorsExact = grossWater / gd.WATER_EXTRACTOR.rate;
    const waterStep = makeMachineStep({
      id: 'water_extractor',
      stage: 'acid',
      building: 'water_extractor',
      exactCount: waterExtractorsExact,
      powerPerUnit: gd.WATER_EXTRACTOR.power,
      inputs: {},
      outputs: { water: grossWater }
    }, ctx);
    steps.push(waterStep);

    const genStep = makeMachineStep({
      id: 'coal_generator',
      stage: 'reactors',
      building: 'coal_generator',
      labelKey: finalFuelItem,
      exactCount: gensExact,
      clock: genClock,
      powerPerUnit: powerPerGen,
      isGenerator: true,
      inputs: { [finalFuelItem]: finalFuelAmount, water: grossWater },
      outputs: {}
    }, ctx);
    steps.push(genStep);

    flowStages.push({
      key: 'reactors',
      cards: [{
        titleKey: 'coal_generator',
        subItem: finalFuelItem,
        building: 'coal_generator',
        count: gensExact,
        power: grossMW,
        isGenerator: true,
        inputs: { [finalFuelItem]: finalFuelAmount, water: grossWater },
        outputs: {}
      }]
    });

    return finalizeResult({
      powerType: 'coal',
      inputItem: 'coal',
      totalInput: totalCoal,
      nodeSummary,
      genClock,
      grossMW,
      coalPath: path,
      finalFuelItem,
      finalFuelAmount,
      plants: {
        building: 'coal_generator',
        exactCount: gensExact,
        totalCount: genStep.totalCount,
        shards: genStep.shards,
        guide: formatBuildGuide(gensExact, genClock)
      },
      water: {
        gross: grossWater,
        recycled: 0,
        net: grossWater,
        extractorsExact: waterExtractorsExact,
        extractorsCount: waterStep.totalCount,
        pipesMk2: Math.ceil(grossWater / gd.PIPES.mk2.cap - 1e-9),
        pipesMk1: Math.ceil(grossWater / gd.PIPES.mk1.cap - 1e-9)
      },
      supplies,
      recycledNotes: {},
      byproducts: {},
      waste: {},
      sunk: {},
      storageFillMinutes: null,
      steps,
      flowStages
    }, ctx);
  }

  function buildEmptyResult(powerType, nodeSummary, genClock) {
    const graphId = powerType === 'fuel'
      ? 'power_fuel'
      : powerType === 'coal'
        ? 'power_coal'
        : 'power_nuclear';
    return {
      powerType,
      inputItem: powerType === 'fuel' ? 'crude_oil' : powerType === 'coal' ? 'coal' : 'uranium',
      totalInput: 0,
      nodeSummary,
      genClock,
      grossMW: 0,
      selfPowerMW: 0,
      extractorPowerMW: 0,
      factoryPowerMW: 0,
      netMW: 0,
      avgMW: 0,
      peakMW: 0,
      recommendedBatteries: 0,
      sinkPointsPerMin: 0,
      constructionCosts: {},
      resourceMapUsage: {},
      plants: {
        building: powerType === 'fuel' ? 'fuel_generator' : powerType === 'coal' ? 'coal_generator' : 'nuclear_power_plant',
        exactCount: 0,
        totalCount: 0,
        shards: 0,
        guide: { full: 0, partial: 0, lastClock: 0, total: 0 }
      },
      water: { gross: 0, recycled: 0, net: 0, extractorsExact: 0, extractorsCount: 0, pipesMk2: 0, pipesMk1: 0 },
      supplies: {},
      recycledNotes: {},
      byproducts: {},
      waste: {},
      sunk: {},
      storageFillMinutes: null,
      steps: [],
      flowStages: [],
      totalBuildings: 0,
      totalShards: 0,
      totalSomersloops: 0,
      graphModel: { graphId, nodes: [], edges: [] }
    };
  }

  /**
   * Recursively decomposes intermediate supplier items down to raw resources using default recipes.
   * Accounts for silica and water byproducts inside the standard Aluminum chain.
   */
  function expandToRawResources(itemsMap) {
    const demand = {};
    const machineTotals = {};
    const byproductCredits = {};
    const highLevel = {};

    for (const [k, v] of Object.entries(itemsMap || {})) {
      if (v > 1e-9) demand[k] = v;
    }

    const order = [
      'heat_sink',
      'crystal_oscillator',
      'electromagnetic_control_rod',
      'alclad_aluminum_sheet',
      'aluminum_casing',
      'aluminum_ingot',
      'aluminum_scrap',
      'alumina_solution',
      'encased_industrial_beam',
      'stator',
      'rotor',
      'ai_limiter',
      'reinforced_iron_plate',
      'steel_beam',
      'steel_pipe',
      'steel_ingot',
      'copper_sheet',
      'cable',
      'wire',
      'quickwire',
      'screw',
      'iron_plate',
      'iron_rod',
      'concrete',
      'quartz_crystal',
      'silica',
      'caterium_ingot',
      'copper_ingot',
      'iron_ingot'
    ];

    const raw = {};
    let subFactoryPower = 0;
    let subFactoryBuildings = 0;

    for (const item of order) {
      let needed = demand[item] || 0;
      const credit = byproductCredits[item] || 0;
      if (credit > 0) {
        const used = Math.min(needed, credit);
        needed -= used;
        byproductCredits[item] -= used;
      }
      if (needed <= 1e-9) {
        delete demand[item];
        continue;
      }
      const recipe = gd.RAW_RECIPES[item];
      if (!recipe) continue;

      delete demand[item];

      const machines = needed / recipe.out;
      const key = `${item}__${recipe.building}`;
      machineTotals[key] = {
        item,
        building: recipe.building,
        exactCount: machines,
        totalCount: Math.ceil(machines - 1e-9),
        guide: formatBuildGuide(machines, 100),
        power: machines * recipe.power
      };
      subFactoryPower += machines * recipe.power;
      subFactoryBuildings += Math.ceil(machines - 1e-9);

      for (const [inp, rate] of Object.entries(recipe.inputs)) {
        addToMap(demand, inp, machines * rate);
      }
      if (recipe.byproducts) {
        for (const [bp, rate] of Object.entries(recipe.byproducts)) {
          addToMap(byproductCredits, bp, machines * rate);
        }
      }
    }

    for (const [item, amount] of Object.entries(demand)) {
      if (amount <= 1e-9) continue;
      if (gd.HIGH_LEVEL_SUPPLIERS.has(item)) {
        addToMap(highLevel, item, amount);
      } else {
        const credit = byproductCredits[item] || 0;
        const netAmount = Math.max(0, amount - credit);
        if (netAmount > 1e-9) {
          addToMap(raw, item, netAmount);
        }
      }
    }

    const machines = Object.values(machineTotals).sort((a, b) => b.power - a.power);

    return {
      raw,
      highLevel,
      machines,
      subFactoryPower,
      subFactoryBuildings,
      remainingCredits: Object.fromEntries(Object.entries(byproductCredits).filter(([, v]) => v > 1e-9))
    };
  }

  /**
   * Main dispatcher.
   */
  function calculate(state) {
    const opts = state.options || {};
    const shared = {
      clockMode: opts.clockMode || 'standard',
      customClock: Number(opts.customClock) || 100,
      overrides: state.overrides || {},
      logistics: state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' }
    };

    if (state.powerType === 'fuel') {
      return calculateFuel({
        nodes: state.nodes.fuel,
        fuelPath: opts.fuelPath,
        genClock: opts.genClock,
        ...shared
      });
    }
    if (state.powerType === 'coal') {
      return calculateCoal({
        nodes: state.nodes.coal,
        coalPath: opts.coalPath,
        genClock: opts.genClock,
        ...shared
      });
    }
    return calculateNuclear({
      nodes: state.nodes.nuclear,
      uraniumCellRecipe: opts.uraniumCellRecipe,
      uraniumRodRecipe: opts.uraniumRodRecipe,
      wasteStrategy: opts.wasteStrategy,
      plutoniumCellRecipe: opts.plutoniumCellRecipe,
      plutoniumRodRecipe: opts.plutoniumRodRecipe,
      genClock: opts.genClock,
      ...shared
    });
  }

  /**
   * Computes side-by-side comparison of alternative recipe strategies for the currently entered nodes.
   */
  function compareEfficiency(state) {
    const opts = state.options || {};
    const genClock = opts.genClock;
    const shared = {
      clockMode: opts.clockMode || 'standard',
      customClock: Number(opts.customClock) || 100,
      logistics: state.logistics || { maxBelt: 'mk6', maxPipe: 'mk2' }
    };

    if (state.powerType === 'nuclear') {
      const variants = [
        {
          id: 'std_store',
          label: 'Standard + Lagern',
          labelEn: 'Default + Store',
          opts: { uraniumCellRecipe: 'std', uraniumRodRecipe: 'std', wasteStrategy: 'store', plutoniumCellRecipe: 'std', plutoniumRodRecipe: 'std' }
        },
        {
          id: 'alt_store',
          label: 'Infused Cell + Fuel Unit (Lagern)',
          labelEn: 'Infused Cell + Fuel Unit (Store)',
          opts: { uraniumCellRecipe: 'alt', uraniumRodRecipe: 'alt', wasteStrategy: 'store', plutoniumCellRecipe: 'std', plutoniumRodRecipe: 'std' }
        },
        {
          id: 'alt_sink',
          label: 'Infused + Fuel Unit + Plutonium Sink (0 Waste)',
          labelEn: 'Infused + Fuel Unit + Plutonium Sink (0 Waste)',
          opts: { uraniumCellRecipe: 'alt', uraniumRodRecipe: 'alt', wasteStrategy: 'sink', plutoniumCellRecipe: 'std', plutoniumRodRecipe: 'alt' }
        },
        {
          id: 'alt_burn',
          label: 'Infused + Fuel Unit + Plutonium Burn',
          labelEn: 'Infused + Fuel Unit + Plutonium Burn',
          opts: { uraniumCellRecipe: 'alt', uraniumRodRecipe: 'alt', wasteStrategy: 'burn', plutoniumCellRecipe: 'std', plutoniumRodRecipe: 'alt' }
        },
        {
          id: 'alt_ficsonium',
          label: 'Infused + Fuel Unit + Ficsonium Full Loop (0 Waste)',
          labelEn: 'Infused + Fuel Unit + Ficsonium Full Loop (0 Waste)',
          opts: { uraniumCellRecipe: 'alt', uraniumRodRecipe: 'alt', wasteStrategy: 'ficsonium', plutoniumCellRecipe: 'std', plutoniumRodRecipe: 'alt' }
        }
      ];

      return variants.map((v) => {
        const res = calculateNuclear({ nodes: state.nodes.nuclear, ...v.opts, genClock, ...shared });
        const matchesWaste = opts.wasteStrategy === v.opts.wasteStrategy;
        const matchesPlut = v.opts.wasteStrategy === 'store'
          ? true
          : (opts.plutoniumCellRecipe === v.opts.plutoniumCellRecipe &&
             opts.plutoniumRodRecipe === v.opts.plutoniumRodRecipe);
        const isActive =
          opts.uraniumCellRecipe === v.opts.uraniumCellRecipe &&
          opts.uraniumRodRecipe === v.opts.uraniumRodRecipe &&
          matchesWaste &&
          matchesPlut;
        return { ...v, result: res, isActive };
      });
    }

    if (state.powerType === 'fuel') {
      const variants = [
        { id: 'fuel_std', label: 'Standard Fuel', labelEn: 'Default Fuel', opts: { fuelPath: 'fuel_std' } },
        { id: 'fuel_diluted', label: 'Alt: Diluted Fuel', labelEn: 'Alt: Diluted Fuel', opts: { fuelPath: 'fuel_diluted' } },
        { id: 'turbofuel_std', label: 'Turbofuel (Diluted)', labelEn: 'Turbofuel (Diluted)', opts: { fuelPath: 'turbofuel_std' } },
        { id: 'turbofuel_blend', label: 'Alt: Turbo Blend Fuel', labelEn: 'Alt: Turbo Blend Fuel', opts: { fuelPath: 'turbofuel_blend' } },
        { id: 'rocket_std', label: 'Rocket Fuel (Standard)', labelEn: 'Rocket Fuel (Default)', opts: { fuelPath: 'rocket_std' } },
        { id: 'rocket_nitro', label: 'Alt: Nitro Rocket Fuel (Meta)', labelEn: 'Alt: Nitro Rocket Fuel (Meta)', opts: { fuelPath: 'rocket_nitro' } }
      ];
      return variants.map((v) => {
        const res = calculateFuel({ nodes: state.nodes.fuel, fuelPath: v.opts.fuelPath, genClock, ...shared });
        return { ...v, result: res, isActive: opts.fuelPath === v.opts.fuelPath };
      });
    }

    const variants = [
      { id: 'coal_std', label: 'Standard-Kohle', labelEn: 'Default Coal', opts: { coalPath: 'coal_std' } },
      { id: 'coal_compacted', label: 'Alt: Compacted Coal', labelEn: 'Alt: Compacted Coal', opts: { coalPath: 'coal_compacted' } }
    ];
    return variants.map((v) => {
      const res = calculateCoal({ nodes: state.nodes.coal, coalPath: v.opts.coalPath, genClock, ...shared });
      return { ...v, result: res, isActive: opts.coalPath === v.opts.coalPath };
    });
  }

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.calc = {
    calculateNodes,
    calculateNuclear,
    calculateFuel,
    calculateCoal,
    expandToRawResources,
    calculate,
    compareEfficiency,
    formatBuildGuide
  };
})(window);
