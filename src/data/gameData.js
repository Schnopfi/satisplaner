(function (root) {
  'use strict';

  const OC_EXPONENT = 1.321928;

  const gameData = {
    OC_EXPONENT,

    MINERS: {
      mk1: { label: 'Mk.1', impure: 30, normal: 60, pure: 120, power: 5 },
      mk2: { label: 'Mk.2', impure: 60, normal: 120, pure: 240, power: 15 },
      mk3: { label: 'Mk.3', impure: 120, normal: 240, pure: 480, power: 45 }
    },

    OIL_EXTRACTOR: { label: 'Oil Extractor', impure: 60, normal: 120, pure: 240, power: 40 },

    BELTS: {
      mk1: { label: 'Mk.1', cap: 60 },
      mk2: { label: 'Mk.2', cap: 120 },
      mk3: { label: 'Mk.3', cap: 270 },
      mk4: { label: 'Mk.4', cap: 480 },
      mk5: { label: 'Mk.5', cap: 780 },
      mk6: { label: 'Mk.6', cap: 1200 }
    },

    PIPES: {
      mk1: { label: 'Mk.1 Pipe', cap: 300 },
      mk2: { label: 'Mk.2 Pipe', cap: 600 }
    },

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

    FLUIDS: new Set([
      'water',
      'crude_oil',
      'sulfuric_acid',
      'nitric_acid',
      'nitrogen_gas',
      'heavy_oil_residue',
      'fuel',
      'turbofuel',
      'rocket_fuel',
      'alumina_solution',
      'excited_photonic_matter',
      'dark_matter_residue'
    ]),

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
      'nitrogen_gas'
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
        inputs: { plutonium_waste: 10, singularity_cell: 10, dark_matter_residue: 200 },
        outputs: { ficsonium: 10 }
      },
      ficsonium_fuel_rod: {
        id: 'ficsonium_fuel_rod',
        building: 'quantum_encoder',
        power: 1000,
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

    calcOverclockPower(basePower, clockPercent) {
      return basePower * Math.pow(clockPercent / 100, OC_EXPONENT);
    },

    calcPowerShards(clockPercent) {
      if (clockPercent <= 100) return 0;
      if (clockPercent <= 150) return 1;
      if (clockPercent <= 200) return 2;
      return 3;
    }
  };

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.gameData = gameData;
})(window);
