(function (root) {
  'use strict';

  const gd = root.SatisPlaner.gameData;
  const ir = root.SatisPlaner.itemRecipes;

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

  function addToMap(map, key, val) {
    if (!val || !Number.isFinite(val) || Math.abs(val) < 1e-10) return;
    map[key] = (map[key] || 0) + val;
  }

  function getActiveRecipe(itemId, selectedRecipes) {
    const customId = selectedRecipes && selectedRecipes[itemId];
    if (customId && ir.RECIPES[customId] && ir.RECIPES[customId].outputItem === itemId) {
      return ir.RECIPES[customId];
    }
    const defaultId = ir.DEFAULT_RECIPES && ir.DEFAULT_RECIPES[itemId];
    if (defaultId && ir.RECIPES[defaultId]) {
      return ir.RECIPES[defaultId];
    }
    const list = ir.RECIPES_BY_OUTPUT && ir.RECIPES_BY_OUTPUT[itemId];
    if (list && list.length && ir.RECIPES[list[0]]) {
      return ir.RECIPES[list[0]];
    }
    return null;
  }

  function isExternalRaw(itemId) {
    if (gd.RAW_RESOURCES.has(itemId)) return true;
    const item = ir.ITEMS[itemId];
    if (item && item.category === 'raw') return true;
    if (itemId === 'excited_photonic_matter' || itemId === 'dark_matter_residue') return true;
    return false;
  }

  /**
   * Computes approximate recipe depth from raw resources (cycle-safe) for topological ordering.
   */
  function computeDepths(selectedRecipes) {
    const memo = {};
    const visiting = new Set();

    function depthOf(itemId) {
      if (memo[itemId] !== undefined) return memo[itemId];
      if (isExternalRaw(itemId)) {
        memo[itemId] = 0;
        return 0;
      }
      if (visiting.has(itemId)) {
        // Cycle detected: assign moderate depth to keep ordering deterministic
        return 2;
      }
      const recipe = getActiveRecipe(itemId, selectedRecipes);
      if (!recipe) {
        memo[itemId] = 0;
        return 0;
      }
      visiting.add(itemId);
      let maxIn = 0;
      for (const inp of Object.keys(recipe.inputs || {})) {
        const d = depthOf(inp);
        if (d > maxIn) maxIn = d;
      }
      visiting.delete(itemId);
      const result = maxIn + 1;
      memo[itemId] = result;
      return result;
    }

    for (const itemId of Object.keys(ir.ITEMS)) {
      depthOf(itemId);
    }
    return memo;
  }

  function stageFromDepth(depth, maxDepth) {
    if (depth <= 0) return 'extraction';
    if (maxDepth <= 2) return depth === 1 ? 'refining' : 'cells';
    const ratio = depth / maxDepth;
    if (ratio <= 0.25) return 'refining';
    if (ratio <= 0.5) return 'cells';
    if (ratio <= 0.75) return 'rods';
    return 'reactors';
  }

  function buildEmptyItemResult(clockMode, customClock) {
    return {
      targets: [],
      rawResources: {},
      resourceMapUsage: {},
      intermediates: {},
      byproducts: {},
      recycledNotes: {},
      activeRecipes: {},
      availableRecipes: {},
      steps: [],
      totalPowerMW: 0,
      avgMW: 0,
      peakPowerMW: 0,
      peakMW: 0,
      recommendedBatteries: 0,
      totalBuildings: 0,
      totalShards: 0,
      totalSomersloops: 0,
      sinkPointsPerMin: 0,
      constructionCosts: {},
      cycleDetected: false,
      clockMode: clockMode || 'standard',
      customClock: customClock || 100,
      graphModel: { graphId: 'item_planner', nodes: [], edges: [] }
    };
  }

  /**
   * Multi-target Satisfactory 1.0 production chain solver with:
   * - Cycle protection (bounded iterative relaxation handles Recycled Plastic/Rubber cleanly)
   * - Byproduct credit offsets (silica from alumina_solution, water from aluminum_scrap, etc.)
   * - Overclocking modes (standard | custom | optimal_balanced | optimal_compact)
   * - Per-node overrides (clock & Somersloops)
   * - Unified graphModel for draggable canvas rendering
   */
  function calculate(state) {
    const ip = (state && state.itemPlanner) || {};
    const clockMode = ip.clockMode || 'standard';
    const customClock = Math.max(1, Math.min(250, Number(ip.customClock) || 100));
    const selectedRecipes = ip.selectedRecipes || {};
    const overrides = (state && state.overrides) || {};

    const targetsRaw = Array.isArray(ip.targets) ? ip.targets : [];
    const targetTotals = {};
    const cleanTargets = [];
    for (const t of targetsRaw) {
      const rate = Number(t && t.rate) || 0;
      const item = t && t.item;
      if (!item || !ir.ITEMS[item] || rate <= 1e-9) continue;
      cleanTargets.push({ id: t.id || `t_${item}`, item, rate });
      addToMap(targetTotals, item, rate);
    }

    if (cleanTargets.length === 0) {
      return buildEmptyItemResult(clockMode, customClock);
    }

    const depths = computeDepths(selectedRecipes);
    const demand = {};
    const byproductPool = {};
    const recycledNotes = {};
    const recipeRuns = {}; // recipeId -> exact machine count (base @ 100%, before Somersloops)
    const activeRecipes = {}; // itemId -> recipeId used
    const availableRecipes = {}; // itemId -> [recipeId, ...]

    for (const [item, rate] of Object.entries(targetTotals)) {
      addToMap(demand, item, rate);
    }

    // Track whether a craftable item should be deferred so byproduct producers run first
    function priorityScore(itemId) {
      // Defer silica & water & heavy_oil_residue slightly so primary chains generate byproducts first
      if (itemId === 'silica') return -1;
      if (itemId === 'heavy_oil_residue') return 0.5;
      if (itemId === 'water') return -10;
      return (depths[itemId] || 1) + 1;
    }

    const MAX_ITERS = 60;
    const EPS = 1e-5;
    let cycleDetected = false;
    const seenCounts = {};

    for (let iter = 0; iter < MAX_ITERS; iter++) {
      // Collect all craftable items with unmet demand
      const candidates = [];
      for (const [itemId, amt] of Object.entries(demand)) {
        if (amt <= EPS) continue;
        if (isExternalRaw(itemId)) continue;
        const recipe = getActiveRecipe(itemId, selectedRecipes);
        if (!recipe) continue;
        candidates.push({ itemId, amt, score: priorityScore(itemId) });
      }
      if (candidates.length === 0) break;

      // Pick highest-priority candidate (downstream first)
      candidates.sort((a, b) => b.score - a.score || b.amt - a.amt);
      const chosen = candidates[0];
      const itemId = chosen.itemId;
      let needed = demand[itemId] || 0;
      delete demand[itemId];

      // Offset against any accumulated byproduct pool first
      const bpAvail = byproductPool[itemId] || 0;
      if (bpAvail > 1e-9) {
        const used = Math.min(needed, bpAvail);
        needed -= used;
        byproductPool[itemId] -= used;
        addToMap(recycledNotes, itemId, used);
      }
      if (needed <= EPS) continue;

      seenCounts[itemId] = (seenCounts[itemId] || 0) + 1;
      if (seenCounts[itemId] > 6) {
        cycleDetected = true;
      }

      const recipe = getActiveRecipe(itemId, selectedRecipes);
      const outRate = recipe.outputs[itemId];
      if (!outRate || outRate <= 1e-12) continue;

      const machines = needed / outRate;
      addToMap(recipeRuns, recipe.id, machines);
      activeRecipes[itemId] = recipe.id;
      if (ir.RECIPES_BY_OUTPUT[itemId]) {
        availableRecipes[itemId] = ir.RECIPES_BY_OUTPUT[itemId].slice();
      }

      // Add recipe inputs to demand
      for (const [inp, rate] of Object.entries(recipe.inputs || {})) {
        const inAmt = machines * rate;
        // If input is available in byproductPool already, use it directly
        const avail = byproductPool[inp] || 0;
        if (avail > 1e-9 && (inp === 'water' || inp === 'silica' || inp === 'heavy_oil_residue')) {
          const used = Math.min(inAmt, avail);
          byproductPool[inp] -= used;
          addToMap(recycledNotes, inp, used);
          const rem = inAmt - used;
          if (rem > EPS) addToMap(demand, inp, rem);
        } else {
          addToMap(demand, inp, inAmt);
        }
      }

      // Credit secondary outputs (byproducts) to byproductPool
      for (const [outItem, rate] of Object.entries(recipe.outputs || {})) {
        if (outItem === itemId) continue;
        addToMap(byproductPool, outItem, machines * rate);
      }
    }

    // Check if any tiny cyclic residual remains after bounded iterations
    const rawResources = {};
    for (const [itemId, amt] of Object.entries(demand)) {
      if (amt <= 1e-4) continue;
      if (!isExternalRaw(itemId)) {
        cycleDetected = true;
      }
      // Offset water / raw against remaining byproduct pool
      const avail = byproductPool[itemId] || 0;
      const used = Math.min(amt, avail);
      if (used > 1e-9) {
        byproductPool[itemId] -= used;
        addToMap(recycledNotes, itemId, used);
      }
      const net = amt - used;
      if (net > 1e-4) {
        addToMap(rawResources, itemId, net);
      }
    }

    // Leftover byproducts
    const byproducts = {};
    for (const [itemId, amt] of Object.entries(byproductPool)) {
      if (amt > 1e-4) byproducts[itemId] = amt;
    }

    // Ensure Water Extractors are added as a step if water is required
    const waterNeed = rawResources.water || 0;

    // Build machine steps with clocking + Somersloop overrides
    const steps = [];
    const intermediates = {};
    let maxDepth = 1;
    for (const recipeId of Object.keys(recipeRuns)) {
      const r = ir.RECIPES[recipeId];
      if (!r) continue;
      const d = depths[r.outputItem] || 1;
      if (d > maxDepth) maxDepth = d;
    }

    for (const [recipeId, exactBase] of Object.entries(recipeRuns)) {
      if (exactBase <= 1e-7) continue;
      const recipe = ir.RECIPES[recipeId];
      if (!recipe) continue;

      const nodeId = `item_${recipe.id}`;
      const override = overrides[nodeId] || null;
      const hasOverride = !!(
        override &&
        ((override.clock !== undefined && override.clock !== null) ||
          Number(override.somersloops) > 0)
      );

      const maxSomersloops = gd.SOMERSLOOP_SLOTS[recipe.building] || 0;
      const loops = hasOverride
        ? Math.max(0, Math.min(maxSomersloops, Math.round(Number(override.somersloops) || 0)))
        : 0;

      const effMode = (override && override.clock !== undefined && override.clock !== null)
        ? 'custom'
        : clockMode;
      const effCustom = (override && override.clock !== undefined && override.clock !== null)
        ? Number(override.clock)
        : customClock;

      const solved = gd.solveClocking(exactBase, effMode, effCustom, loops, maxSomersloops, false);
      const avgBase = recipe.power || 0;
      const peakBase = recipe.peakPower || avgBase;
      const totalPower = solved.powerFactor * avgBase;
      const peakPower = solved.powerFactor * peakBase;

      const inputs = {};
      const outputs = {};
      for (const [inp, rate] of Object.entries(recipe.inputs || {})) {
        inputs[inp] = exactBase * rate;
      }
      for (const [out, rate] of Object.entries(recipe.outputs || {})) {
        const amt = exactBase * rate;
        outputs[out] = amt;
        if (!targetTotals[out]) {
          addToMap(intermediates, out, amt);
        }
      }

      const d = depths[recipe.outputItem] || 1;
      steps.push({
        id: nodeId,
        recipeId: recipe.id,
        outputItem: recipe.outputItem,
        labelKey: recipe.outputItem,
        recipeNameKey: recipe.nameKey || recipe.id,
        stage: stageFromDepth(d, maxDepth),
        depth: d,
        building: recipe.building,
        isAlt: !!recipe.isAlt,
        exactCount: solved.exactCount,
        exactBase,
        totalCount: solved.totalCount,
        fullCount: solved.fullCount,
        partialCount: solved.partialCount,
        lastClock: solved.lastClock,
        baseClock: solved.clockPercent,
        clockPercent: solved.clockPercent,
        clockMode: effMode,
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
        inputs,
        outputs,
        isRecycled: Object.keys(recipe.outputs || {}).length > 1,
        isGenerator: false,
        isSink: false,
        hasOverride
      });
    }

    // Add Water Extractor step if raw water > 0
    if (waterNeed > 1e-4) {
      const weId = 'item_water_extractor';
      const override = overrides[weId] || null;
      const hasOverride = !!(override && override.clock !== undefined && override.clock !== null);
      const effMode = hasOverride ? 'custom' : clockMode;
      const effCustom = hasOverride ? Number(override.clock) : customClock;
      const weBase = waterNeed / gd.WATER_EXTRACTOR.rate;
      const solved = gd.solveClocking(weBase, effMode, effCustom, 0, 0, false);

      steps.push({
        id: weId,
        recipeId: 'water_extractor',
        outputItem: 'water',
        labelKey: 'water_extractor',
        recipeNameKey: 'water_extractor',
        stage: 'extraction',
        depth: 0,
        building: 'water_extractor',
        isAlt: false,
        exactCount: solved.exactCount,
        exactBase: weBase,
        totalCount: solved.totalCount,
        fullCount: solved.fullCount,
        partialCount: solved.partialCount,
        lastClock: solved.lastClock,
        baseClock: solved.clockPercent,
        clockPercent: solved.clockPercent,
        clockMode: effMode,
        clockSummary: solved.clockSummary,
        somersloops: 0,
        totalSomersloops: 0,
        maxSomersloops: 0,
        powerMult: 1,
        outMult: 1,
        powerPerUnit: gd.WATER_EXTRACTOR.power,
        peakPowerPerUnit: gd.WATER_EXTRACTOR.power,
        totalPower: solved.powerFactor * gd.WATER_EXTRACTOR.power,
        peakPower: solved.powerFactor * gd.WATER_EXTRACTOR.power,
        shards: solved.shards,
        inputs: {},
        outputs: { water: waterNeed },
        isRecycled: false,
        isGenerator: false,
        isSink: false,
        hasOverride
      });
    }

    // Sort steps downstream-last (extraction -> refining -> intermediates -> target)
    steps.sort((a, b) => (a.depth || 0) - (b.depth || 0) || b.totalPower - a.totalPower);

    // Totals
    const totalPowerMW = steps.reduce((acc, s) => acc + s.totalPower, 0);
    const peakPowerMW = steps.reduce((acc, s) => acc + s.peakPower, 0);
    const totalBuildings = steps.reduce((acc, s) => acc + s.totalCount, 0);
    const totalShards = steps.reduce((acc, s) => acc + s.shards, 0);
    const totalSomersloops = steps.reduce((acc, s) => acc + (s.totalSomersloops || 0), 0);
    const recommendedBatteries = peakPowerMW > totalPowerMW + 1e-3
      ? Math.ceil((peakPowerMW - totalPowerMW) / 100)
      : 0;

    let sinkPointsPerMin = 0;
    for (const [item, rate] of Object.entries(targetTotals)) {
      sinkPointsPerMin += rate * ((gd.SINK_POINTS && gd.SINK_POINTS[item]) || 0);
    }

    const constructionCosts = gd.calcConstructionCosts(steps, null);

    // Map limits
    const resourceMapUsage = {};
    const limits = gd.WORLD_RESOURCE_LIMITS || {};
    for (const [item, rate] of Object.entries(rawResources)) {
      if (limits[item] === undefined) continue;
      const limit = limits[item];
      resourceMapUsage[item] = {
        rate,
        limit,
        percent: limit > 0 ? (rate / limit) * 100 : 0
      };
    }

    // Build unified graphModel
    const graphModel = buildItemGraphModel(rawResources, targetTotals, steps, recycledNotes);

    return {
      targets: cleanTargets,
      rawResources,
      resourceMapUsage,
      intermediates,
      byproducts,
      recycledNotes,
      activeRecipes,
      availableRecipes,
      steps,
      totalPowerMW,
      avgMW: totalPowerMW,
      peakPowerMW,
      peakMW: peakPowerMW,
      recommendedBatteries,
      totalBuildings,
      totalShards,
      totalSomersloops,
      sinkPointsPerMin,
      constructionCosts,
      cycleDetected,
      clockMode,
      customClock,
      graphModel
    };
  }

  function buildItemGraphModel(rawResources, targetTotals, steps, recycledNotes) {
    const nodes = [];
    const edges = [];
    const nodeIds = new Set();

    // Source nodes for raw resources (except water which already has item_water_extractor step)
    for (const [item, rate] of Object.entries(rawResources)) {
      if (rate <= 1e-4) continue;
      if (item === 'water') continue;
      const id = `raw_${item}`;
      nodes.push({
        id,
        stage: 'extraction',
        kind: 'source',
        title: item,
        subtitle: item === 'crude_oil' ? 'oil_extractor' : item === 'nitrogen_gas' ? 'resource_well' : 'miner',
        building: item === 'crude_oil' ? 'oil_extractor' : 'miner',
        recipeId: null,
        exactCount: 0,
        totalCount: 0,
        clockSummary: '',
        clockPercent: 100,
        clockMode: 'standard',
        somersloops: 0,
        maxSomersloops: 0,
        shards: 0,
        powerMW: 0,
        peakPowerMW: 0,
        isGenerator: false,
        isRecycled: false,
        overridable: false,
        hasOverride: false,
        inputs: [],
        outputs: [{ item, rate }]
      });
      nodeIds.add(id);
    }

    // Machine step nodes
    for (const s of steps) {
      nodes.push({
        id: s.id,
        stage: s.stage,
        kind: 'machine',
        title: s.labelKey,
        subtitle: s.isAlt ? s.recipeId : s.building,
        building: s.building,
        recipeId: s.recipeId,
        exactCount: s.exactCount,
        totalCount: s.totalCount,
        clockSummary: s.clockSummary,
        clockPercent: s.clockPercent,
        clockMode: s.clockMode,
        somersloops: s.somersloops || 0,
        maxSomersloops: s.maxSomersloops || 0,
        shards: s.shards || 0,
        powerMW: -s.totalPower,
        peakPowerMW: -s.peakPower,
        isGenerator: false,
        isRecycled: !!s.isRecycled,
        overridable: true,
        hasOverride: !!s.hasOverride,
        inputs: Object.entries(s.inputs || {}).filter(([, r]) => r > 1e-5).map(([item, rate]) => ({ item, rate })),
        outputs: Object.entries(s.outputs || {}).filter(([, r]) => r > 1e-5).map(([item, rate]) => ({ item, rate }))
      });
      nodeIds.add(s.id);
    }

    // Target output nodes
    for (const [item, rate] of Object.entries(targetTotals)) {
      if (rate <= 1e-4) continue;
      const id = `target_${item}`;
      nodes.push({
        id,
        stage: 'sink',
        kind: 'target',
        title: item,
        subtitle: 'target',
        building: 'awesome_sink',
        recipeId: null,
        exactCount: 1,
        totalCount: 1,
        clockSummary: '',
        clockPercent: 100,
        clockMode: 'standard',
        somersloops: 0,
        maxSomersloops: 0,
        shards: 0,
        powerMW: 0,
        peakPowerMW: 0,
        isGenerator: false,
        isRecycled: false,
        overridable: false,
        hasOverride: false,
        inputs: [{ item, rate }],
        outputs: []
      });
      nodeIds.add(id);
    }

    // Build producers index
    const producers = {};
    for (const n of nodes) {
      for (const out of n.outputs) {
        if (!producers[out.item]) producers[out.item] = [];
        producers[out.item].push({
          nodeId: n.id,
          remaining: out.rate,
          isByproduct: n.outputs.length > 1 && n.outputs[0].item !== out.item
        });
      }
    }

    let edgeSeq = 0;
    for (const consumer of nodes) {
      for (const inp of consumer.inputs) {
        const list = producers[inp.item];
        if (!list || !list.length) continue;

        let need = inp.rate;
        const ordered = list.slice().sort((a, b) => (b.isByproduct ? 1 : 0) - (a.isByproduct ? 1 : 0));

        for (const prod of ordered) {
          if (need <= 1e-5) break;
          if (prod.remaining <= 1e-5) continue;
          if (!nodeIds.has(prod.nodeId) || !nodeIds.has(consumer.id)) continue;
          if (prod.nodeId === consumer.id) continue;

          const flow = Math.min(need, prod.remaining);
          prod.remaining -= flow;
          need -= flow;

          edges.push({
            id: `ie_${edgeSeq++}`,
            from: prod.nodeId,
            to: consumer.id,
            item: inp.item,
            rate: flow,
            isFluid: gd.FLUIDS.has(inp.item),
            isRadioactive: RADIOACTIVE_ITEMS.has(inp.item),
            isRecycled: !!prod.isByproduct || !!(recycledNotes && recycledNotes[inp.item] && prod.isByproduct)
          });
        }
      }
    }

    return { graphId: 'item_planner', nodes, edges };
  }

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.itemCalc = {
    calculate,
    getActiveRecipe
  };
})(window);
