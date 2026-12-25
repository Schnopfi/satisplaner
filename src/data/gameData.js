(function (root) {
  'use strict';

  const OC_EXPONENT = 1.321928;

  const SOMERSLOOP_SLOTS = {
    constructor: 1,
    assembler: 2,
    manufacturer: 4,
    refinery: 4,
    blender: 4,
    foundry: 2,
    smelter: 1,
    particle_accelerator: 4,
    quantum_encoder: 4
  };

  // Satisfactory 1.0 total map max extraction (/min at Mk.3 / Oil / Pressurizer @ 250%)
  const WORLD_RESOURCE_LIMITS = {
    uranium: 2100,
    crude_oil: 12600,
    coal: 42300,
    sulfur: 10800,
    limestone: 69300,
    iron_ore: 92100,
    copper_ore: 36900,
    caterium_ore: 15000,
    raw_quartz: 13500,
    bauxite: 12300,
    nitrogen_gas: 12000,
    sam: 10200
  };

  // Satisfactory 1.0 AWESOME Sink points (key outputs, fuel rods, intermediate & Space Elevator parts)
  const SINK_POINTS = {
    // Raw / Ingots / Basic
    iron_ore: 1,
    copper_ore: 3,
    limestone: 2,
    coal: 3,
    caterium_ore: 7,
    raw_quartz: 15,
    sulfur: 11,
    bauxite: 8,
    uranium: 35,
    sam: 20,
    iron_ingot: 2,
    copper_ingot: 6,
    caterium_ingot: 42,
    steel_ingot: 8,
    aluminum_ingot: 131,
    ficsite_ingot: 1936,
    iron_plate: 6,
    iron_rod: 4,
    screw: 2,
    wire: 6,
    cable: 24,
    copper_sheet: 24,
    copper_powder: 72,
    quickwire: 17,
    concrete: 12,
    silica: 20,
    quartz_crystal: 50,
    steel_beam: 64,
    steel_pipe: 24,
    polymer_resin: 12,
    petroleum_coke: 20,
    compacted_coal: 28,
    plastic: 75,
    rubber: 60,
    reanimated_sam: 160,
    // Parts
    reinforced_iron_plate: 120,
    modular_frame: 408,
    rotor: 140,
    stator: 240,
    motor: 1520,
    encased_industrial_beam: 528,
    alclad_aluminum_sheet: 266,
    aluminum_casing: 393,
    empty_canister: 60,
    battery: 465,
    heat_sink: 2804,
    cooling_system: 12006,
    heavy_modular_frame: 10800,
    fused_modular_frame: 62840,
    pressure_conversion_cube: 255088,
    // Electronics & Quantum
    circuit_board: 696,
    ai_limiter: 920,
    high_speed_connector: 3776,
    computer: 8352,
    supercomputer: 97352,
    crystal_oscillator: 3072,
    radio_control_unit: 32352,
    electromagnetic_control_rod: 2560,
    turbo_motor: 240496,
    sam_fluctuator: 1968,
    superposition_oscillator: 37292,
    neural_quantum_processor: 248034,
    ficsite_trigon: 1291,
    singularity_cell: 114675,
    time_crystal: 960,
    dark_matter_crystal: 1780,
    diamonds: 240,
    // Nuclear & Fuel
    encased_uranium_cell: 147,
    uranium_fuel_rod: 43468,
    plutonium_pellet: 484,
    encased_plutonium_cell: 1088,
    plutonium_fuel_rod: 153184,
    // Space Elevator Parts
    smart_plating: 520,
    versatile_framework: 1176,
    automated_wiring: 1440,
    modular_engine: 9960,
    adaptive_control_unit: 76368,
    assembly_director_system: 500176,
    magnetic_field_generator: 11000,
    thermal_propulsion_rocket: 728508,
    nuclear_pasta: 538976,
    biochemical_sculptor: 301778,
    ballistic_warp_drive: 2895334,
    ai_expansion_server: 597652
  };

  // Construction material costs per building (Satisfactory 1.0)
  const BUILDING_COSTS = {
    miner: { portable_miner: 3, steel_pipe: 10, supercomputer: 5, fused_modular_frame: 5, turbo_motor: 3 },
    oil_extractor: { motor: 15, encased_industrial_beam: 20, cable: 60 },
    water_extractor: { copper_sheet: 20, reinforced_iron_plate: 10, rotor: 10 },
    smelter: { iron_rod: 5, wire: 8 },
    foundry: { modular_frame: 10, rotor: 10, concrete: 20 },
    constructor: { reinforced_iron_plate: 2, cable: 8 },
    assembler: { reinforced_iron_plate: 8, rotor: 4, cable: 10 },
    manufacturer: { motor: 10, heavy_modular_frame: 20, cable: 50, plastic: 50 },
    refinery: { motor: 10, encased_industrial_beam: 10, steel_pipe: 30, copper_sheet: 20 },
    blender: { motor: 20, heavy_modular_frame: 10, aluminum_casing: 50, radio_control_unit: 5 },
    particle_accelerator: { radio_control_unit: 25, electromagnetic_control_rod: 100, supercomputer: 10, cooling_system: 50, fused_modular_frame: 20, turbo_motor: 10 },
    quantum_encoder: { turbo_motor: 20, supercomputer: 20, cooling_system: 50, time_crystal: 50, ficsite_trigon: 100 },
    nuclear_power_plant: { concrete: 250, heavy_modular_frame: 25, supercomputer: 5, cable: 100, alclad_aluminum_sheet: 100 },
    fuel_generator: { computer: 5, heavy_modular_frame: 10, motor: 15, rubber: 50, quickwire: 50 },
    coal_generator: { reinforced_iron_plate: 20, rotor: 10, cable: 30 },
    awesome_sink: { reinforced_iron_plate: 15, cable: 30, concrete: 45 }
  };

  const BELTS = {
    mk1: { label: 'Mk.1', cap: 60 },
    mk2: { label: 'Mk.2', cap: 120 },
    mk3: { label: 'Mk.3', cap: 270 },
    mk4: { label: 'Mk.4', cap: 480 },
    mk5: { label: 'Mk.5', cap: 780 },
    mk6: { label: 'Mk.6', cap: 1200 }
  };

  const PIPES = {
    mk1: { label: 'Mk.1 Pipe', cap: 300 },
    mk2: { label: 'Mk.2 Pipe', cap: 600 }
  };

  const FLUIDS = new Set([
    'water',
    'crude_oil',
    'sulfuric_acid',
    'nitric_acid',
    'nitrogen_gas',
    'heavy_oil_residue',
    'fuel',
    'turbofuel',
    'rocket_fuel',
    'ionized_fuel',
    'alumina_solution',
    'excited_photonic_matter',
    'dark_matter_residue'
  ]);

  function calcOverclockPower(basePower, clockPercent) {
    if (clockPercent <= 0) return 0;
    return basePower * Math.pow(clockPercent / 100, OC_EXPONENT);
  }

  function calcPowerShards(clockPercent) {
    if (clockPercent <= 100 + 1e-6) return 0;
    if (clockPercent <= 150 + 1e-6) return 1;
    if (clockPercent <= 200 + 1e-6) return 2;
    return 3;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function formatPct(n) {
    const r = Math.round(n * 10) / 10;
    return Number.isInteger(r) ? `${r}%` : `${r.toFixed(1)}%`;
  }

  /**
   * Solves machine count, clocking schedule, shards, and Somersloop scaling.
   *
   * Somersloop mechanics (Satisfactory 1.0):
   *   outMult = 1 + (loops / maxSlots)   (1..2)
   *   powerMult = outMult * outMult      (1..4)
   *
   * clockMode:
   *   - 'standard': 100% clock (N full @ 100% + 1 partial if needed)
   *   - 'custom': customClock (1..250%)
   *   - 'optimal_balanced': ceil(effectiveExact) identical machines all underclocked evenly
   *   - 'optimal_compact': min machines ceil(effectiveExact / 2.5), all clocked evenly (<=250%)
   */
  function solveClocking(exactBase, clockMode, customClock, loops, maxSlots, isGenerator) {
    const eps = 1e-6;
    const base = Number(exactBase) || 0;
    const mode = clockMode || 'standard';
    const slots = !isGenerator && Number(maxSlots) > 0 ? Math.floor(Number(maxSlots)) : 0;
    const clampedLoops = slots > 0 ? Math.max(0, Math.min(slots, Math.round(Number(loops) || 0))) : 0;
    const outMult = slots > 0 ? 1 + (clampedLoops / slots) : 1;
    const powerMult = outMult * outMult;

    if (base <= eps) {
      return {
        effectiveExact: 0,
        exactCount: 0,
        totalCount: 0,
        fullCount: 0,
        partialCount: 0,
        lastClock: 0,
        clockPercent: mode === 'custom' ? Math.max(1, Math.min(250, Number(customClock) || 100)) : 100,
        clockSummary: '0×',
        shards: 0,
        outMult,
        powerMult,
        loops: clampedLoops,
        maxSlots: slots,
        totalLoops: 0,
        powerFactor: 0,
        exactPowerFactor: 0
      };
    }

    const effectiveExact = base / outMult;

    let exactCount = effectiveExact;
    let totalCount = 0;
    let fullCount = 0;
    let partialCount = 0;
    let clockPercent = 100;
    let lastClock = 0;
    let shards = 0;
    let clockSummary = '';
    let powerFactor = 0;

    if (mode === 'optimal_balanced') {
      totalCount = Math.max(1, Math.ceil(effectiveExact - eps));
      clockPercent = round2((effectiveExact / totalCount) * 100);
      if (clockPercent < 0.01) clockPercent = 0.01;
      fullCount = totalCount;
      partialCount = 0;
      lastClock = clockPercent;
      exactCount = effectiveExact;
      const frac = effectiveExact / totalCount;
      shards = totalCount * calcPowerShards(clockPercent);
      powerFactor = isGenerator
        ? effectiveExact
        : totalCount * Math.pow(frac, OC_EXPONENT) * powerMult;
      clockSummary = `${totalCount}× @ ${formatPct(clockPercent)}`;
    } else if (mode === 'optimal_compact') {
      totalCount = Math.max(1, Math.ceil((effectiveExact / 2.5) - eps));
      const frac = effectiveExact / totalCount;
      clockPercent = Math.min(250, round2(frac * 100));
      fullCount = totalCount;
      partialCount = 0;
      lastClock = clockPercent;
      exactCount = effectiveExact;
      shards = totalCount * calcPowerShards(clockPercent);
      powerFactor = isGenerator
        ? effectiveExact
        : totalCount * Math.pow(Math.min(2.5, frac), OC_EXPONENT) * powerMult;
      clockSummary = `${totalCount}× @ ${formatPct(clockPercent)}`;
    } else if (mode === 'custom') {
      clockPercent = Math.max(1, Math.min(250, Number(customClock) || 100));
      const scale = clockPercent / 100;
      exactCount = effectiveExact / scale;
      fullCount = Math.floor(exactCount + eps);
      const remainder = exactCount - fullCount;
      if (remainder > eps) {
        partialCount = 1;
        lastClock = round2(remainder * clockPercent);
        totalCount = fullCount + 1;
        shards = fullCount * calcPowerShards(clockPercent) + calcPowerShards(lastClock);
        powerFactor = isGenerator
          ? effectiveExact
          : (fullCount * Math.pow(scale, OC_EXPONENT) + Math.pow(remainder * scale, OC_EXPONENT)) * powerMult;
        clockSummary = fullCount > 0
          ? `${fullCount}× @ ${formatPct(clockPercent)} + 1× @ ${formatPct(lastClock)}`
          : `1× @ ${formatPct(lastClock)}`;
      } else {
        partialCount = 0;
        lastClock = 0;
        totalCount = fullCount;
        shards = totalCount * calcPowerShards(clockPercent);
        powerFactor = isGenerator
          ? effectiveExact
          : fullCount * Math.pow(scale, OC_EXPONENT) * powerMult;
        clockSummary = `${totalCount}× @ ${formatPct(clockPercent)}`;
      }
    } else {
      // 'standard' (100%)
      clockPercent = 100;
      exactCount = effectiveExact;
      fullCount = Math.floor(exactCount + eps);
      const remainder = exactCount - fullCount;
      if (remainder > eps) {
        partialCount = 1;
        lastClock = round2(remainder * 100);
        totalCount = fullCount + 1;
        shards = 0;
        powerFactor = isGenerator
          ? effectiveExact
          : (fullCount + Math.pow(remainder, OC_EXPONENT)) * powerMult;
        clockSummary = fullCount > 0
          ? `${fullCount}× @ 100% + 1× @ ${formatPct(lastClock)}`
          : `1× @ ${formatPct(lastClock)}`;
      } else {
        partialCount = 0;
        lastClock = 0;
        totalCount = fullCount;
        shards = 0;
        powerFactor = isGenerator
          ? effectiveExact
          : fullCount * powerMult;
        clockSummary = `${totalCount}× @ 100%`;
      }
    }

    const exactPowerFactor = isGenerator
      ? effectiveExact
      : effectiveExact * Math.pow(clockPercent / 100, OC_EXPONENT - 1) * powerMult;

    return {
      effectiveExact,
      exactCount,
      totalCount,
      fullCount,
      partialCount,
      lastClock,
      clockPercent,
      clockSummary,
      shards,
      outMult,
      powerMult,
      loops: clampedLoops,
      maxSlots: slots,
      totalLoops: totalCount * clampedLoops,
      powerFactor,
      exactPowerFactor
    };
  }

  /**
   * Computes aggregated construction materials for all buildings in steps + extraction nodes.
   */
  function calcConstructionCosts(steps, nodeSummary) {
    const totals = {};
    const addBuilding = (building, count) => {
      if (!building || !count || count <= 0) return;
      const cost = BUILDING_COSTS[building];
      if (!cost) return;
      for (const [item, qty] of Object.entries(cost)) {
        totals[item] = (totals[item] || 0) + qty * count;
      }
    };

    if (nodeSummary && Array.isArray(nodeSummary.details)) {
      for (const n of nodeSummary.details) {
        addBuilding(n.building || 'miner', 1);
      }
    }

    for (const s of steps || []) {
      const cnt = s.totalCount || 0;
      if (cnt <= 0) continue;
      addBuilding(s.building, cnt);
    }

    return totals;
  }

  /**
   * Calculates how many belts or pipes are required to move `rate`/min of `item`.
   */
  function calcBeltPipeCount(item, rate, maxBelt, maxPipe) {
    const isFluid = FLUIDS.has(item);
    let cap = 1200;
    let label = 'Mk.6';

    if (isFluid) {
      if (typeof maxPipe === 'number' && maxPipe > 0) {
        cap = maxPipe;
        const found = Object.values(PIPES).find((p) => p.cap === cap);
        label = found ? found.label : `${cap} m³/min`;
      } else {
        const pipe = PIPES[maxPipe || 'mk2'] || PIPES.mk2;
        cap = pipe.cap;
        label = pipe.label;
      }
    } else {
      if (typeof maxBelt === 'number' && maxBelt > 0) {
        cap = maxBelt;
        const found = Object.values(BELTS).find((b) => b.cap === cap);
        label = found ? found.label : `${cap}/min`;
      } else {
        const belt = BELTS[maxBelt || 'mk6'] || BELTS.mk6;
        cap = belt.cap;
        label = belt.label;
      }
    }

    const absRate = Math.max(0, Number(rate) || 0);
    const count = absRate <= 1e-9 ? 0 : Math.ceil((absRate / cap) - 1e-9);
    return { count, cap, label, isFluid };
  }

  const gameData = {
    OC_EXPONENT,
    SOMERSLOOP_SLOTS,
    WORLD_RESOURCE_LIMITS,
    SINK_POINTS,
    BUILDING_COSTS,

    MINERS: {
      mk1: { label: 'Mk.1', impure: 30, normal: 60, pure: 120, power: 5 },
      mk2: { label: 'Mk.2', impure: 60, normal: 120, pure: 240, power: 15 },
      mk3: { label: 'Mk.3', impure: 120, normal: 240, pure: 480, power: 45 }
    },

    OIL_EXTRACTOR: { label: 'Oil Extractor', impure: 60, normal: 120, pure: 240, power: 40 },

    BELTS,
    PIPES,

    WATER_EXTRACTOR: {
      rate: 120,
      power: 20
    },

    INDUSTRIAL_STORAGE_SLOTS: 48,
    WASTE_STACK_SIZE: 500,

    BUILDINGS: {
      smelter: { power: 4 },
      foundry: { power: 16 },
      constructor: { power: 4 },
      assembler: { power: 15 },
      manufacturer: { power: 55 },
      refinery: { power: 30 },
      blender: { power: 75 },
      water_extractor: { power: 20 },
      particle_accelerator_pellet: { power: 500, minPower: 250, maxPower: 750, building: 'particle_accelerator' },
      particle_accelerator_instant: { power: 375, minPower: 250, maxPower: 500, building: 'particle_accelerator' },
      particle_accelerator_ficsonium: { power: 1000, minPower: 500, maxPower: 1500, building: 'particle_accelerator' },
      quantum_encoder: { power: 1000, minPower: 0, maxPower: 2000, building: 'quantum_encoder' },
      awesome_sink: { power: 30 },
      nuclear_power_plant: { power: 2500, water: 240 },
      fuel_generator: { power: 250 },
      coal_generator: { power: 75, water: 45 }
    },

    FLUIDS,

    RAW_RESOURCES: new Set([
      'uranium',
      'crude_oil',
      'coal',
      'water',
      'sulfur',
      'limestone',
      'iron_ore',
      'copper_ore',
      'caterium_ore',
      'raw_quartz',
      'bauxite',
      'nitrogen_gas',
      'sam'
    ]),

    HIGH_LEVEL_SUPPLIERS: new Set([
      'pressure_conversion_cube',
      'singularity_cell',
      'ficsite_trigon',
      'excited_photonic_matter',
      'dark_matter_residue'
    ]),

    // Satisfactory 1.0 verified power recipes (all rates per minute @ 100% clock speed)
    POWER_RECIPES: {
      // Uranium chain
      encased_uranium_cell_std: {
        id: 'encased_uranium_cell_std',
        building: 'blender',
        power: 75,
        inputs: { uranium: 50, concrete: 15, sulfuric_acid: 40 },
        outputs: { encased_uranium_cell: 25, sulfuric_acid: 10 }
      },
      encased_uranium_cell_alt: {
        id: 'encased_uranium_cell_alt',
        building: 'manufacturer',
        power: 55,
        inputs: { uranium: 25, silica: 15, sulfur: 25, quickwire: 75 },
        outputs: { encased_uranium_cell: 20 }
      },
      sulfuric_acid: {
        id: 'sulfuric_acid',
        building: 'refinery',
        power: 30,
        inputs: { sulfur: 50, water: 50 },
        outputs: { sulfuric_acid: 50 }
      },
      uranium_fuel_rod_std: {
        id: 'uranium_fuel_rod_std',
        building: 'manufacturer',
        power: 55,
        inputs: { encased_uranium_cell: 20, encased_industrial_beam: 1.2, electromagnetic_control_rod: 2 },
        outputs: { uranium_fuel_rod: 0.4 }
      },
      uranium_fuel_rod_alt: {
        id: 'uranium_fuel_rod_alt',
        building: 'manufacturer',
        power: 55,
        inputs: { encased_uranium_cell: 20, electromagnetic_control_rod: 2, crystal_oscillator: 0.6, rotor: 2 },
        outputs: { uranium_fuel_rod: 0.6 }
      },
      nuclear_uranium: {
        building: 'nuclear_power_plant',
        powerOut: 2500,
        burnRate: 0.2,
        water: 240,
        wasteOut: 10,
        wasteItem: 'uranium_waste'
      },

      // Plutonium recycling chain
      nitric_acid: {
        id: 'nitric_acid',
        building: 'blender',
        power: 75,
        inputs: { nitrogen_gas: 120, water: 30, iron_plate: 10 },
        outputs: { nitric_acid: 30 }
      },
      non_fissile_uranium: {
        id: 'non_fissile_uranium',
        building: 'blender',
        power: 75,
        inputs: { uranium_waste: 37.5, silica: 25, nitric_acid: 15, sulfuric_acid: 15 },
        outputs: { non_fissile_uranium: 50, water: 15 }
      },
      plutonium_pellet: {
        id: 'plutonium_pellet',
        building: 'particle_accelerator',
        power: 500,
        peakPower: 750,
        inputs: { non_fissile_uranium: 100, uranium_waste: 25 },
        outputs: { plutonium_pellet: 30 }
      },
      encased_plutonium_cell_std: {
        id: 'encased_plutonium_cell_std',
        building: 'assembler',
        power: 15,
        inputs: { plutonium_pellet: 10, concrete: 20 },
        outputs: { encased_plutonium_cell: 5 }
      },
      encased_plutonium_cell_alt: {
        id: 'encased_plutonium_cell_alt',
        building: 'particle_accelerator',
        power: 375,
        peakPower: 500,
        inputs: { non_fissile_uranium: 150, aluminum_casing: 20 },
        outputs: { encased_plutonium_cell: 20 }
      },
      plutonium_fuel_rod_std: {
        id: 'plutonium_fuel_rod_std',
        building: 'manufacturer',
        power: 55,
        inputs: { encased_plutonium_cell: 7.5, steel_beam: 4.5, electromagnetic_control_rod: 1.5, heat_sink: 2.5 },
        outputs: { plutonium_fuel_rod: 0.25 }
      },
      plutonium_fuel_rod_alt: {
        id: 'plutonium_fuel_rod_alt',
        building: 'assembler',
        power: 15,
        inputs: { encased_plutonium_cell: 10, pressure_conversion_cube: 0.5 },
        outputs: { plutonium_fuel_rod: 0.5 }
      },
      nuclear_plutonium: {
        building: 'nuclear_power_plant',
        powerOut: 2500,
        burnRate: 0.1,
        water: 240,
        wasteOut: 1,
        wasteItem: 'plutonium_waste'
      },

      // Ficsonium loop (Tier 9, 0 waste)
      ficsonium: {
        id: 'ficsonium',
        building: 'particle_accelerator',
        power: 1000,
        peakPower: 1500,
        inputs: { plutonium_waste: 10, singularity_cell: 10, dark_matter_residue: 200 },
        outputs: { ficsonium: 10 }
      },
      ficsonium_fuel_rod: {
        id: 'ficsonium_fuel_rod',
        building: 'quantum_encoder',
        power: 1000,
        peakPower: 2000,
        inputs: { ficsonium: 5, electromagnetic_control_rod: 5, ficsite_trigon: 100, excited_photonic_matter: 50 },
        outputs: { ficsonium_fuel_rod: 2.5, dark_matter_residue: 50 }
      },
      nuclear_ficsonium: {
        building: 'nuclear_power_plant',
        powerOut: 2500,
        burnRate: 1.0,
        water: 240,
        wasteOut: 0,
        wasteItem: null
      },

      // Oil / Fuel chain
      fuel_std: {
        building: 'refinery',
        power: 30,
        inputs: { crude_oil: 60 },
        outputs: { fuel: 40, polymer_resin: 30 }
      },
      heavy_oil_residue: {
        building: 'refinery',
        power: 30,
        inputs: { crude_oil: 30 },
        outputs: { heavy_oil_residue: 40, polymer_resin: 20 }
      },
      diluted_fuel: {
        building: 'blender',
        power: 75,
        inputs: { heavy_oil_residue: 50, water: 100 },
        outputs: { fuel: 100 }
      },
      petroleum_coke: {
        building: 'refinery',
        power: 30,
        inputs: { heavy_oil_residue: 40 },
        outputs: { petroleum_coke: 120 }
      },
      compacted_coal: {
        building: 'assembler',
        power: 15,
        inputs: { coal: 25, sulfur: 25 },
        outputs: { compacted_coal: 25 }
      },
      turbofuel_std: {
        building: 'refinery',
        power: 30,
        inputs: { fuel: 22.5, compacted_coal: 15 },
        outputs: { turbofuel: 18.75 }
      },
      turbo_blend_fuel: {
        building: 'blender',
        power: 75,
        inputs: { fuel: 15, heavy_oil_residue: 30, sulfur: 22.5, petroleum_coke: 22.5 },
        outputs: { turbofuel: 45 }
      },
      rocket_fuel_std: {
        building: 'blender',
        power: 75,
        inputs: { turbofuel: 60, nitric_acid: 10 },
        outputs: { rocket_fuel: 100, compacted_coal: 10 }
      },
      nitro_rocket_fuel: {
        building: 'blender',
        power: 75,
        inputs: { fuel: 100, nitrogen_gas: 75, sulfur: 100, coal: 50 },
        outputs: { rocket_fuel: 150, compacted_coal: 25 }
      },

      FUEL_BURN_RATES: {
        fuel: 20,
        turbofuel: 7.5,
        rocket_fuel: 25 / 6
      },

      COAL_BURN_RATES: {
        coal: 15,
        compacted_coal: 50 / 7
      }
    },

    // Standard recipes for recursive expansion to raw resources
    RAW_RECIPES: {
      concrete: { building: 'constructor', power: 4, out: 15, inputs: { limestone: 45 } },
      silica: { building: 'constructor', power: 4, out: 37.5, inputs: { raw_quartz: 22.5 } },
      quartz_crystal: { building: 'constructor', power: 4, out: 22.5, inputs: { raw_quartz: 37.5 } },
      iron_ingot: { building: 'smelter', power: 4, out: 30, inputs: { iron_ore: 30 } },
      copper_ingot: { building: 'smelter', power: 4, out: 30, inputs: { copper_ore: 30 } },
      caterium_ingot: { building: 'smelter', power: 4, out: 15, inputs: { caterium_ore: 45 } },
      steel_ingot: { building: 'foundry', power: 16, out: 45, inputs: { iron_ore: 45, coal: 45 } },
      iron_plate: { building: 'constructor', power: 4, out: 20, inputs: { iron_ingot: 30 } },
      iron_rod: { building: 'constructor', power: 4, out: 15, inputs: { iron_ingot: 15 } },
      screw: { building: 'constructor', power: 4, out: 40, inputs: { iron_rod: 10 } },
      reinforced_iron_plate: { building: 'assembler', power: 15, out: 5, inputs: { iron_plate: 30, screw: 60 } },
      wire: { building: 'constructor', power: 4, out: 30, inputs: { copper_ingot: 15 } },
      cable: { building: 'constructor', power: 4, out: 30, inputs: { wire: 60 } },
      copper_sheet: { building: 'constructor', power: 4, out: 10, inputs: { copper_ingot: 20 } },
      quickwire: { building: 'constructor', power: 4, out: 60, inputs: { caterium_ingot: 12 } },
      steel_beam: { building: 'constructor', power: 4, out: 15, inputs: { steel_ingot: 60 } },
      steel_pipe: { building: 'constructor', power: 4, out: 20, inputs: { steel_ingot: 30 } },
      encased_industrial_beam: { building: 'assembler', power: 15, out: 6, inputs: { steel_beam: 18, concrete: 36 } },
      stator: { building: 'assembler', power: 15, out: 5, inputs: { steel_pipe: 15, wire: 40 } },
      rotor: { building: 'assembler', power: 15, out: 4, inputs: { iron_rod: 20, screw: 100 } },
      ai_limiter: { building: 'assembler', power: 15, out: 5, inputs: { copper_sheet: 25, quickwire: 100 } },
      electromagnetic_control_rod: { building: 'assembler', power: 15, out: 4, inputs: { stator: 6, ai_limiter: 4 } },
      crystal_oscillator: { building: 'manufacturer', power: 55, out: 1, inputs: { quartz_crystal: 18, cable: 14, reinforced_iron_plate: 2.5 } },
      // Aluminum chain (with net water & silica byproducts accounted as offsets where appropriate)
      alumina_solution: { building: 'refinery', power: 30, out: 120, inputs: { bauxite: 120, water: 180 }, byproducts: { silica: 50 } },
      aluminum_scrap: { building: 'refinery', power: 30, out: 360, inputs: { alumina_solution: 240, coal: 120 }, byproducts: { water: 120 } },
      aluminum_ingot: { building: 'foundry', power: 16, out: 60, inputs: { aluminum_scrap: 90, silica: 75 } },
      alclad_aluminum_sheet: { building: 'assembler', power: 15, out: 30, inputs: { aluminum_ingot: 30, copper_ingot: 10 } },
      aluminum_casing: { building: 'constructor', power: 4, out: 60, inputs: { aluminum_ingot: 90 } },
      heat_sink: { building: 'assembler', power: 15, out: 7.5, inputs: { alclad_aluminum_sheet: 37.5, copper_sheet: 22.5 } }
    },

    calcOverclockPower,
    calcPowerShards,
    solveClocking,
    calcConstructionCosts,
    calcBeltPipeCount
  };

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.gameData = gameData;
})(window);
