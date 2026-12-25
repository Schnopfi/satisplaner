(function (root) {
  'use strict';

  const gd = root.SatisPlaner.gameData;
  const sp = (id) => (gd.SINK_POINTS && gd.SINK_POINTS[id]) || 0;

  // Satisfactory 1.0 Items catalog (raw, ingots, basic parts, oil/fluids, aluminum, electronics, quantum, Space Elevator)
  const ITEMS = {
    // Raw Resources
    iron_ore: { id: 'iron_ore', category: 'raw', sinkPoints: sp('iron_ore') },
    copper_ore: { id: 'copper_ore', category: 'raw', sinkPoints: sp('copper_ore') },
    limestone: { id: 'limestone', category: 'raw', sinkPoints: sp('limestone') },
    coal: { id: 'coal', category: 'raw', sinkPoints: sp('coal') },
    caterium_ore: { id: 'caterium_ore', category: 'raw', sinkPoints: sp('caterium_ore') },
    raw_quartz: { id: 'raw_quartz', category: 'raw', sinkPoints: sp('raw_quartz') },
    sulfur: { id: 'sulfur', category: 'raw', sinkPoints: sp('sulfur') },
    bauxite: { id: 'bauxite', category: 'raw', sinkPoints: sp('bauxite') },
    uranium: { id: 'uranium', category: 'raw', sinkPoints: sp('uranium') },
    sam: { id: 'sam', category: 'raw', sinkPoints: sp('sam') },
    crude_oil: { id: 'crude_oil', category: 'raw', isFluid: true },
    water: { id: 'water', category: 'raw', isFluid: true },
    nitrogen_gas: { id: 'nitrogen_gas', category: 'raw', isFluid: true },

    // Ingots
    iron_ingot: { id: 'iron_ingot', category: 'ingot', sinkPoints: sp('iron_ingot') },
    copper_ingot: { id: 'copper_ingot', category: 'ingot', sinkPoints: sp('copper_ingot') },
    caterium_ingot: { id: 'caterium_ingot', category: 'ingot', sinkPoints: sp('caterium_ingot') },
    steel_ingot: { id: 'steel_ingot', category: 'ingot', sinkPoints: sp('steel_ingot') },
    aluminum_ingot: { id: 'aluminum_ingot', category: 'ingot', sinkPoints: sp('aluminum_ingot') },
    ficsite_ingot: { id: 'ficsite_ingot', category: 'ingot', sinkPoints: sp('ficsite_ingot') },

    // Basic Parts
    iron_plate: { id: 'iron_plate', category: 'part', sinkPoints: sp('iron_plate') },
    iron_rod: { id: 'iron_rod', category: 'part', sinkPoints: sp('iron_rod') },
    screw: { id: 'screw', category: 'part', sinkPoints: sp('screw') },
    wire: { id: 'wire', category: 'part', sinkPoints: sp('wire') },
    cable: { id: 'cable', category: 'part', sinkPoints: sp('cable') },
    copper_sheet: { id: 'copper_sheet', category: 'part', sinkPoints: sp('copper_sheet') },
    copper_powder: { id: 'copper_powder', category: 'part', sinkPoints: sp('copper_powder') },
    quickwire: { id: 'quickwire', category: 'part', sinkPoints: sp('quickwire') },
    concrete: { id: 'concrete', category: 'part', sinkPoints: sp('concrete') },
    silica: { id: 'silica', category: 'part', sinkPoints: sp('silica') },
    quartz_crystal: { id: 'quartz_crystal', category: 'part', sinkPoints: sp('quartz_crystal') },
    steel_beam: { id: 'steel_beam', category: 'part', sinkPoints: sp('steel_beam') },
    steel_pipe: { id: 'steel_pipe', category: 'part', sinkPoints: sp('steel_pipe') },
    compacted_coal: { id: 'compacted_coal', category: 'part', sinkPoints: sp('compacted_coal') },
    polymer_resin: { id: 'polymer_resin', category: 'oil', sinkPoints: sp('polymer_resin') },
    petroleum_coke: { id: 'petroleum_coke', category: 'oil', sinkPoints: sp('petroleum_coke') },

    // Oil, Plastic, Rubber & Fluids
    heavy_oil_residue: { id: 'heavy_oil_residue', category: 'oil', isFluid: true },
    fuel: { id: 'fuel', category: 'oil', isFluid: true },
    turbofuel: { id: 'turbofuel', category: 'oil', isFluid: true },
    rocket_fuel: { id: 'rocket_fuel', category: 'oil', isFluid: true },
    plastic: { id: 'plastic', category: 'oil', sinkPoints: sp('plastic') },
    rubber: { id: 'rubber', category: 'oil', sinkPoints: sp('rubber') },
    empty_canister: { id: 'empty_canister', category: 'oil', sinkPoints: sp('empty_canister') },
    sulfuric_acid: { id: 'sulfuric_acid', category: 'fluid', isFluid: true },
    nitric_acid: { id: 'nitric_acid', category: 'fluid', isFluid: true },

    // Aluminum Chain
    alumina_solution: { id: 'alumina_solution', category: 'aluminum', isFluid: true },
    aluminum_scrap: { id: 'aluminum_scrap', category: 'aluminum' },
    alclad_aluminum_sheet: { id: 'alclad_aluminum_sheet', category: 'aluminum', sinkPoints: sp('alclad_aluminum_sheet') },
    aluminum_casing: { id: 'aluminum_casing', category: 'aluminum', sinkPoints: sp('aluminum_casing') },

    // Intermediate / Mechanical Parts
    reinforced_iron_plate: { id: 'reinforced_iron_plate', category: 'part', sinkPoints: sp('reinforced_iron_plate') },
    modular_frame: { id: 'modular_frame', category: 'part', sinkPoints: sp('modular_frame') },
    rotor: { id: 'rotor', category: 'part', sinkPoints: sp('rotor') },
    stator: { id: 'stator', category: 'part', sinkPoints: sp('stator') },
    motor: { id: 'motor', category: 'advanced', sinkPoints: sp('motor') },
    encased_industrial_beam: { id: 'encased_industrial_beam', category: 'part', sinkPoints: sp('encased_industrial_beam') },
    heat_sink: { id: 'heat_sink', category: 'aluminum', sinkPoints: sp('heat_sink') },
    cooling_system: { id: 'cooling_system', category: 'advanced', sinkPoints: sp('cooling_system') },
    battery: { id: 'battery', category: 'advanced', sinkPoints: sp('battery') },
    heavy_modular_frame: { id: 'heavy_modular_frame', category: 'advanced', sinkPoints: sp('heavy_modular_frame') },
    fused_modular_frame: { id: 'fused_modular_frame', category: 'advanced', sinkPoints: sp('fused_modular_frame') },
    pressure_conversion_cube: { id: 'pressure_conversion_cube', category: 'quantum', sinkPoints: sp('pressure_conversion_cube') },

    // Electronics
    circuit_board: { id: 'circuit_board', category: 'electronics', sinkPoints: sp('circuit_board') },
    ai_limiter: { id: 'ai_limiter', category: 'electronics', sinkPoints: sp('ai_limiter') },
    high_speed_connector: { id: 'high_speed_connector', category: 'electronics', sinkPoints: sp('high_speed_connector') },
    crystal_oscillator: { id: 'crystal_oscillator', category: 'electronics', sinkPoints: sp('crystal_oscillator') },
    computer: { id: 'computer', category: 'electronics', sinkPoints: sp('computer') },
    supercomputer: { id: 'supercomputer', category: 'electronics', sinkPoints: sp('supercomputer') },
    radio_control_unit: { id: 'radio_control_unit', category: 'electronics', sinkPoints: sp('radio_control_unit') },
    electromagnetic_control_rod: { id: 'electromagnetic_control_rod', category: 'electronics', sinkPoints: sp('electromagnetic_control_rod') },
    turbo_motor: { id: 'turbo_motor', category: 'advanced', sinkPoints: sp('turbo_motor') },

    // Quantum / Tier 9
    reanimated_sam: { id: 'reanimated_sam', category: 'quantum', sinkPoints: sp('reanimated_sam') },
    sam_fluctuator: { id: 'sam_fluctuator', category: 'quantum', sinkPoints: sp('sam_fluctuator') },
    diamonds: { id: 'diamonds', category: 'quantum', sinkPoints: sp('diamonds') },
    time_crystal: { id: 'time_crystal', category: 'quantum', sinkPoints: sp('time_crystal') },
    dark_matter_residue: { id: 'dark_matter_residue', category: 'quantum', isFluid: true },
    dark_matter_crystal: { id: 'dark_matter_crystal', category: 'quantum', sinkPoints: sp('dark_matter_crystal') },
    excited_photonic_matter: { id: 'excited_photonic_matter', category: 'quantum', isFluid: true },
    superposition_oscillator: { id: 'superposition_oscillator', category: 'quantum', sinkPoints: sp('superposition_oscillator') },
    neural_quantum_processor: { id: 'neural_quantum_processor', category: 'quantum', sinkPoints: sp('neural_quantum_processor') },
    ficsite_trigon: { id: 'ficsite_trigon', category: 'quantum', sinkPoints: sp('ficsite_trigon') },
    singularity_cell: { id: 'singularity_cell', category: 'quantum', sinkPoints: sp('singularity_cell') },

    // Nuclear-adjacent items (for reference / cross-compatibility)
    encased_uranium_cell: { id: 'encased_uranium_cell', category: 'nuclear', sinkPoints: sp('encased_uranium_cell') },
    uranium_fuel_rod: { id: 'uranium_fuel_rod', category: 'nuclear', sinkPoints: sp('uranium_fuel_rod') },

    // Space Elevator Parts (Phases 1-5)
    smart_plating: { id: 'smart_plating', category: 'space_elevator', sinkPoints: sp('smart_plating') },
    versatile_framework: { id: 'versatile_framework', category: 'space_elevator', sinkPoints: sp('versatile_framework') },
    automated_wiring: { id: 'automated_wiring', category: 'space_elevator', sinkPoints: sp('automated_wiring') },
    modular_engine: { id: 'modular_engine', category: 'space_elevator', sinkPoints: sp('modular_engine') },
    adaptive_control_unit: { id: 'adaptive_control_unit', category: 'space_elevator', sinkPoints: sp('adaptive_control_unit') },
    assembly_director_system: { id: 'assembly_director_system', category: 'space_elevator', sinkPoints: sp('assembly_director_system') },
    magnetic_field_generator: { id: 'magnetic_field_generator', category: 'space_elevator', sinkPoints: sp('magnetic_field_generator') },
    thermal_propulsion_rocket: { id: 'thermal_propulsion_rocket', category: 'space_elevator', sinkPoints: sp('thermal_propulsion_rocket') },
    nuclear_pasta: { id: 'nuclear_pasta', category: 'space_elevator', sinkPoints: sp('nuclear_pasta') },
    biochemical_sculptor: { id: 'biochemical_sculptor', category: 'space_elevator', sinkPoints: sp('biochemical_sculptor') },
    ballistic_warp_drive: { id: 'ballistic_warp_drive', category: 'space_elevator', sinkPoints: sp('ballistic_warp_drive') },
    ai_expansion_server: { id: 'ai_expansion_server', category: 'space_elevator', sinkPoints: sp('ai_expansion_server') }
  };

  function makeRecipe(id, building, isAlt, inputs, outputs, extra) {
    const basePower = (gd.BUILDINGS[building] && gd.BUILDINGS[building].power) || 0;
    const outKeys = Object.keys(outputs);
    return Object.assign({
      id,
      nameKey: id,
      outputItem: outKeys[0],
      building,
      power: basePower,
      isAlt: !!isAlt,
      inputs,
      outputs
    }, extra || {});
  }

  // Verified Satisfactory 1.0 Standard & Alternate Recipes (all rates /min @ 100%)
  const RECIPES = {
    // --- Ingots ---
    iron_ingot_std: makeRecipe('iron_ingot_std', 'smelter', false, { iron_ore: 30 }, { iron_ingot: 30 }),
    iron_ingot_pure: makeRecipe('iron_ingot_pure', 'refinery', true, { iron_ore: 35, water: 20 }, { iron_ingot: 65 }),
    iron_alloy_ingot: makeRecipe('iron_alloy_ingot', 'foundry', true, { iron_ore: 40, copper_ore: 10 }, { iron_ingot: 75 }),

    copper_ingot_std: makeRecipe('copper_ingot_std', 'smelter', false, { copper_ore: 30 }, { copper_ingot: 30 }),
    copper_ingot_pure: makeRecipe('copper_ingot_pure', 'refinery', true, { copper_ore: 15, water: 10 }, { copper_ingot: 37.5 }),
    copper_alloy_ingot: makeRecipe('copper_alloy_ingot', 'foundry', true, { copper_ore: 50, iron_ore: 50 }, { copper_ingot: 100 }),

    caterium_ingot_std: makeRecipe('caterium_ingot_std', 'smelter', false, { caterium_ore: 45 }, { caterium_ingot: 15 }),
    caterium_ingot_pure: makeRecipe('caterium_ingot_pure', 'refinery', true, { caterium_ore: 24, water: 24 }, { caterium_ingot: 12 }),

    steel_ingot_std: makeRecipe('steel_ingot_std', 'foundry', false, { iron_ore: 45, coal: 45 }, { steel_ingot: 45 }),
    steel_ingot_solid: makeRecipe('steel_ingot_solid', 'foundry', true, { iron_ingot: 40, coal: 40 }, { steel_ingot: 60 }),
    steel_ingot_coke: makeRecipe('steel_ingot_coke', 'foundry', true, { iron_ore: 75, petroleum_coke: 75 }, { steel_ingot: 100 }),
    steel_ingot_compacted: makeRecipe('steel_ingot_compacted', 'foundry', true, { iron_ore: 5, compacted_coal: 2.5 }, { steel_ingot: 10 }),

    aluminum_ingot_std: makeRecipe('aluminum_ingot_std', 'foundry', false, { aluminum_scrap: 90, silica: 75 }, { aluminum_ingot: 60 }),
    aluminum_ingot_pure: makeRecipe('aluminum_ingot_pure', 'smelter', true, { aluminum_scrap: 60 }, { aluminum_ingot: 30 }),

    ficsite_ingot_iron: makeRecipe('ficsite_ingot_iron', 'particle_accelerator', true, { reanimated_sam: 40, iron_ingot: 240 }, { ficsite_ingot: 10 }, { power: 500, peakPower: 750 }),
    ficsite_ingot_aluminum: makeRecipe('ficsite_ingot_aluminum', 'particle_accelerator', false, { reanimated_sam: 60, aluminum_ingot: 120 }, { ficsite_ingot: 30 }, { power: 500, peakPower: 750 }),

    // --- Basic Parts ---
    iron_plate_std: makeRecipe('iron_plate_std', 'constructor', false, { iron_ingot: 30 }, { iron_plate: 20 }),
    iron_plate_coated: makeRecipe('iron_plate_coated', 'assembler', true, { iron_ingot: 37.5, plastic: 7.5 }, { iron_plate: 75 }),
    iron_plate_steel_cast: makeRecipe('iron_plate_steel_cast', 'foundry', true, { iron_ingot: 15, steel_ingot: 15 }, { iron_plate: 45 }),

    iron_rod_std: makeRecipe('iron_rod_std', 'constructor', false, { iron_ingot: 15 }, { iron_rod: 15 }),
    iron_rod_steel: makeRecipe('iron_rod_steel', 'constructor', true, { steel_ingot: 12 }, { iron_rod: 48 }),

    screw_std: makeRecipe('screw_std', 'constructor', false, { iron_rod: 10 }, { screw: 40 }),
    screw_cast: makeRecipe('screw_cast', 'constructor', true, { iron_ingot: 12.5 }, { screw: 50 }),
    screw_steel: makeRecipe('screw_steel', 'constructor', true, { steel_beam: 5 }, { screw: 260 }),

    wire_std: makeRecipe('wire_std', 'constructor', false, { copper_ingot: 15 }, { wire: 30 }),
    wire_iron: makeRecipe('wire_iron', 'constructor', true, { iron_ingot: 12.5 }, { wire: 22.5 }),
    wire_caterium: makeRecipe('wire_caterium', 'constructor', true, { caterium_ingot: 15 }, { wire: 120 }),
    wire_fused: makeRecipe('wire_fused', 'assembler', true, { copper_ingot: 12, caterium_ingot: 3 }, { wire: 90 }),

    cable_std: makeRecipe('cable_std', 'constructor', false, { wire: 60 }, { cable: 30 }),
    cable_insulated: makeRecipe('cable_insulated', 'assembler', true, { wire: 45, rubber: 30 }, { cable: 100 }),
    cable_coated: makeRecipe('cable_coated', 'assembler', true, { wire: 37.5, heavy_oil_residue: 15 }, { cable: 67.5 }),

    copper_sheet_std: makeRecipe('copper_sheet_std', 'constructor', false, { copper_ingot: 20 }, { copper_sheet: 10 }),
    copper_sheet_steamed: makeRecipe('copper_sheet_steamed', 'refinery', true, { copper_ingot: 22.5, water: 22.5 }, { copper_sheet: 22.5 }),

    copper_powder_std: makeRecipe('copper_powder_std', 'constructor', false, { copper_ingot: 300 }, { copper_powder: 50 }),

    quickwire_std: makeRecipe('quickwire_std', 'constructor', false, { caterium_ingot: 12 }, { quickwire: 60 }),
    quickwire_fused: makeRecipe('quickwire_fused', 'assembler', true, { caterium_ingot: 7.5, copper_ingot: 37.5 }, { quickwire: 90 }),

    concrete_std: makeRecipe('concrete_std', 'constructor', false, { limestone: 45 }, { concrete: 15 }),
    concrete_wet: makeRecipe('concrete_wet', 'refinery', true, { limestone: 120, water: 100 }, { concrete: 80 }),
    concrete_rubber: makeRecipe('concrete_rubber', 'assembler', true, { limestone: 100, rubber: 20 }, { concrete: 90 }),

    silica_std: makeRecipe('silica_std', 'constructor', false, { raw_quartz: 22.5 }, { silica: 37.5 }),
    silica_cheap: makeRecipe('silica_cheap', 'assembler', true, { raw_quartz: 22.5, limestone: 37.5 }, { silica: 52.5 }),

    quartz_crystal_std: makeRecipe('quartz_crystal_std', 'constructor', false, { raw_quartz: 37.5 }, { quartz_crystal: 22.5 }),
    quartz_crystal_pure: makeRecipe('quartz_crystal_pure', 'refinery', true, { raw_quartz: 67.5, water: 37.5 }, { quartz_crystal: 52.5 }),

    steel_beam_std: makeRecipe('steel_beam_std', 'constructor', false, { steel_ingot: 60 }, { steel_beam: 15 }),
    steel_beam_molded: makeRecipe('steel_beam_molded', 'foundry', true, { steel_ingot: 120, concrete: 80 }, { steel_beam: 45 }),

    steel_pipe_std: makeRecipe('steel_pipe_std', 'constructor', false, { steel_ingot: 30 }, { steel_pipe: 20 }),
    steel_pipe_iron: makeRecipe('steel_pipe_iron', 'constructor', true, { iron_ingot: 100 }, { steel_pipe: 25 }),
    steel_pipe_molded: makeRecipe('steel_pipe_molded', 'foundry', true, { steel_ingot: 50, concrete: 30 }, { steel_pipe: 50 }),

    compacted_coal_std: makeRecipe('compacted_coal_std', 'assembler', false, { coal: 25, sulfur: 25 }, { compacted_coal: 25 }),
    petroleum_coke_std: makeRecipe('petroleum_coke_std', 'refinery', false, { heavy_oil_residue: 40 }, { petroleum_coke: 120 }),

    // --- Oil, Plastic, Rubber & Fuels ---
    plastic_std: makeRecipe('plastic_std', 'refinery', false, { crude_oil: 30 }, { plastic: 20, heavy_oil_residue: 10 }),
    plastic_residual: makeRecipe('plastic_residual', 'refinery', true, { polymer_resin: 60, water: 20 }, { plastic: 20 }),
    plastic_recycled: makeRecipe('plastic_recycled', 'refinery', true, { rubber: 30, fuel: 30 }, { plastic: 60 }),

    rubber_std: makeRecipe('rubber_std', 'refinery', false, { crude_oil: 30 }, { rubber: 20, heavy_oil_residue: 20 }),
    rubber_residual: makeRecipe('rubber_residual', 'refinery', true, { polymer_resin: 40, water: 40 }, { rubber: 20 }),
    rubber_recycled: makeRecipe('rubber_recycled', 'refinery', true, { plastic: 30, fuel: 30 }, { rubber: 60 }),

    heavy_oil_residue_alt: makeRecipe('heavy_oil_residue_alt', 'refinery', true, { crude_oil: 30 }, { heavy_oil_residue: 40, polymer_resin: 20 }),
    polymer_resin_std: makeRecipe('polymer_resin_std', 'refinery', false, { crude_oil: 60 }, { polymer_resin: 130, heavy_oil_residue: 20 }),

    fuel_std: makeRecipe('fuel_std', 'refinery', false, { crude_oil: 60 }, { fuel: 40, polymer_resin: 30 }),
    fuel_residual: makeRecipe('fuel_residual', 'refinery', false, { heavy_oil_residue: 60 }, { fuel: 40 }),
    fuel_diluted: makeRecipe('fuel_diluted', 'blender', true, { heavy_oil_residue: 50, water: 100 }, { fuel: 100 }),

    turbofuel_std: makeRecipe('turbofuel_std', 'refinery', false, { fuel: 22.5, compacted_coal: 15 }, { turbofuel: 18.75 }),
    turbofuel_blend: makeRecipe('turbofuel_blend', 'blender', true, { fuel: 15, heavy_oil_residue: 30, sulfur: 22.5, petroleum_coke: 22.5 }, { turbofuel: 45 }),

    rocket_fuel_std: makeRecipe('rocket_fuel_std', 'blender', false, { turbofuel: 60, nitric_acid: 10 }, { rocket_fuel: 100, compacted_coal: 10 }),
    rocket_fuel_nitro: makeRecipe('rocket_fuel_nitro', 'blender', true, { fuel: 100, nitrogen_gas: 75, sulfur: 100, coal: 50 }, { rocket_fuel: 150, compacted_coal: 25 }),

    empty_canister_std: makeRecipe('empty_canister_std', 'constructor', false, { plastic: 30 }, { empty_canister: 60 }),
    empty_canister_steel: makeRecipe('empty_canister_steel', 'constructor', true, { steel_ingot: 40 }, { empty_canister: 40 }),

    // --- Acids & Aluminum ---
    sulfuric_acid_std: makeRecipe('sulfuric_acid_std', 'refinery', false, { sulfur: 50, water: 50 }, { sulfuric_acid: 50 }),
    nitric_acid_std: makeRecipe('nitric_acid_std', 'blender', false, { nitrogen_gas: 120, water: 30, iron_plate: 10 }, { nitric_acid: 30 }),

    alumina_solution_std: makeRecipe('alumina_solution_std', 'refinery', false, { bauxite: 120, water: 180 }, { alumina_solution: 120, silica: 50 }),
    alumina_solution_sloppy: makeRecipe('alumina_solution_sloppy', 'refinery', true, { bauxite: 200, water: 200 }, { alumina_solution: 240 }),

    aluminum_scrap_std: makeRecipe('aluminum_scrap_std', 'refinery', false, { alumina_solution: 240, coal: 120 }, { aluminum_scrap: 360, water: 120 }),
    aluminum_scrap_electrode: makeRecipe('aluminum_scrap_electrode', 'refinery', true, { alumina_solution: 180, petroleum_coke: 60 }, { aluminum_scrap: 300, water: 105 }),

    alclad_aluminum_sheet_std: makeRecipe('alclad_aluminum_sheet_std', 'assembler', false, { aluminum_ingot: 30, copper_ingot: 10 }, { alclad_aluminum_sheet: 30 }),
    aluminum_casing_std: makeRecipe('aluminum_casing_std', 'constructor', false, { aluminum_ingot: 90 }, { aluminum_casing: 60 }),
    aluminum_casing_alclad: makeRecipe('aluminum_casing_alclad', 'assembler', true, { aluminum_ingot: 150, copper_ingot: 75 }, { aluminum_casing: 112.5 }),

    // --- Intermediate & Mechanical Parts ---
    reinforced_iron_plate_std: makeRecipe('reinforced_iron_plate_std', 'assembler', false, { iron_plate: 30, screw: 60 }, { reinforced_iron_plate: 5 }),
    reinforced_iron_plate_stitched: makeRecipe('reinforced_iron_plate_stitched', 'assembler', true, { iron_plate: 18.75, wire: 37.5 }, { reinforced_iron_plate: 5.625 }),
    reinforced_iron_plate_bolted: makeRecipe('reinforced_iron_plate_bolted', 'assembler', true, { iron_plate: 90, screw: 250 }, { reinforced_iron_plate: 15 }),
    reinforced_iron_plate_adhered: makeRecipe('reinforced_iron_plate_adhered', 'assembler', true, { iron_plate: 11.25, rubber: 3.75 }, { reinforced_iron_plate: 3.75 }),

    modular_frame_std: makeRecipe('modular_frame_std', 'assembler', false, { reinforced_iron_plate: 3, iron_rod: 12 }, { modular_frame: 2 }),
    modular_frame_bolted: makeRecipe('modular_frame_bolted', 'assembler', true, { reinforced_iron_plate: 7.5, screw: 140 }, { modular_frame: 5 }),
    modular_frame_steeled: makeRecipe('modular_frame_steeled', 'assembler', true, { reinforced_iron_plate: 2, steel_pipe: 10 }, { modular_frame: 3 }),

    rotor_std: makeRecipe('rotor_std', 'assembler', false, { iron_rod: 20, screw: 100 }, { rotor: 4 }),
    rotor_steel: makeRecipe('rotor_steel', 'assembler', true, { steel_pipe: 10, wire: 30 }, { rotor: 5 }),
    rotor_copper: makeRecipe('rotor_copper', 'assembler', true, { copper_sheet: 22.5, screw: 195 }, { rotor: 11.25 }),

    stator_std: makeRecipe('stator_std', 'assembler', false, { steel_pipe: 15, wire: 40 }, { stator: 5 }),
    stator_quickwire: makeRecipe('stator_quickwire', 'assembler', true, { steel_pipe: 16, quickwire: 60 }, { stator: 8 }),

    motor_std: makeRecipe('motor_std', 'assembler', false, { rotor: 10, stator: 10 }, { motor: 5 }),
    motor_electric: makeRecipe('motor_electric', 'assembler', true, { electromagnetic_control_rod: 3.75, rotor: 7.5 }, { motor: 7.5 }),
    motor_rigor: makeRecipe('motor_rigor', 'manufacturer', true, { rotor: 3.75, stator: 3.75, crystal_oscillator: 1.25 }, { motor: 7.5 }),

    encased_industrial_beam_std: makeRecipe('encased_industrial_beam_std', 'assembler', false, { steel_beam: 18, concrete: 36 }, { encased_industrial_beam: 6 }),
    encased_industrial_beam_pipe: makeRecipe('encased_industrial_beam_pipe', 'assembler', true, { steel_pipe: 24, concrete: 20 }, { encased_industrial_beam: 4 }),

    heavy_modular_frame_std: makeRecipe('heavy_modular_frame_std', 'manufacturer', false, { modular_frame: 10, steel_pipe: 40, encased_industrial_beam: 10, screw: 240 }, { heavy_modular_frame: 2 }),
    heavy_modular_frame_encased: makeRecipe('heavy_modular_frame_encased', 'manufacturer', true, { modular_frame: 7.5, encased_industrial_beam: 9.375, steel_pipe: 33.75, concrete: 20.625 }, { heavy_modular_frame: 2.8125 }),
    heavy_modular_frame_flexible: makeRecipe('heavy_modular_frame_flexible', 'manufacturer', true, { modular_frame: 18.75, encased_industrial_beam: 11.25, rubber: 75, screw: 390 }, { heavy_modular_frame: 3.75 }),

    fused_modular_frame_std: makeRecipe('fused_modular_frame_std', 'blender', false, { heavy_modular_frame: 1.5, aluminum_casing: 75, nitrogen_gas: 37.5 }, { fused_modular_frame: 1.5 }),
    fused_modular_frame_heat: makeRecipe('fused_modular_frame_heat', 'blender', true, { heavy_modular_frame: 3, aluminum_ingot: 150, nitric_acid: 24, fuel: 30 }, { fused_modular_frame: 3 }),

    heat_sink_std: makeRecipe('heat_sink_std', 'assembler', false, { alclad_aluminum_sheet: 37.5, copper_sheet: 22.5 }, { heat_sink: 7.5 }),
    heat_sink_exchanger: makeRecipe('heat_sink_exchanger', 'assembler', true, { aluminum_casing: 30, rubber: 30 }, { heat_sink: 10 }),

    cooling_system_std: makeRecipe('cooling_system_std', 'blender', false, { heat_sink: 12, rubber: 12, water: 30, nitrogen_gas: 150 }, { cooling_system: 6 }),
    cooling_system_device: makeRecipe('cooling_system_device', 'blender', true, { heat_sink: 10, motor: 2.5, nitrogen_gas: 60 }, { cooling_system: 5 }),

    battery_std: makeRecipe('battery_std', 'blender', false, { sulfuric_acid: 50, alumina_solution: 40, aluminum_casing: 20 }, { battery: 20, water: 30 }),
    battery_classic: makeRecipe('battery_classic', 'manufacturer', true, { sulfur: 45, alclad_aluminum_sheet: 52.5, plastic: 60, wire: 90 }, { battery: 30 }),

    pressure_conversion_cube_std: makeRecipe('pressure_conversion_cube_std', 'assembler', false, { fused_modular_frame: 1, radio_control_unit: 2 }, { pressure_conversion_cube: 1 }),

    // --- Electronics ---
    circuit_board_std: makeRecipe('circuit_board_std', 'assembler', false, { copper_sheet: 15, plastic: 30 }, { circuit_board: 7.5 }),
    circuit_board_silicon: makeRecipe('circuit_board_silicon', 'assembler', true, { copper_sheet: 27.5, silica: 27.5 }, { circuit_board: 12.5 }),
    circuit_board_caterium: makeRecipe('circuit_board_caterium', 'assembler', true, { plastic: 12.5, quickwire: 37.5 }, { circuit_board: 8.75 }),
    circuit_board_electrode: makeRecipe('circuit_board_electrode', 'assembler', true, { rubber: 20, petroleum_coke: 40 }, { circuit_board: 5 }),

    ai_limiter_std: makeRecipe('ai_limiter_std', 'assembler', false, { copper_sheet: 25, quickwire: 100 }, { ai_limiter: 5 }),
    ai_limiter_plastic: makeRecipe('ai_limiter_plastic', 'assembler', true, { quickwire: 120, plastic: 28 }, { ai_limiter: 8 }),

    high_speed_connector_std: makeRecipe('high_speed_connector_std', 'manufacturer', false, { quickwire: 210, cable: 37.5, circuit_board: 3.75 }, { high_speed_connector: 3.75 }),
    high_speed_connector_silicon: makeRecipe('high_speed_connector_silicon', 'manufacturer', true, { quickwire: 90, silica: 37.5, circuit_board: 3 }, { high_speed_connector: 3 }),

    crystal_oscillator_std: makeRecipe('crystal_oscillator_std', 'manufacturer', false, { quartz_crystal: 18, cable: 14, reinforced_iron_plate: 2.5 }, { crystal_oscillator: 1 }),
    crystal_oscillator_insulated: makeRecipe('crystal_oscillator_insulated', 'manufacturer', true, { quartz_crystal: 18.75, rubber: 13.125, ai_limiter: 1.875 }, { crystal_oscillator: 1.875 }),

    computer_std: makeRecipe('computer_std', 'manufacturer', false, { circuit_board: 10, cable: 20, plastic: 40 }, { computer: 2.5 }),
    computer_crystal: makeRecipe('computer_crystal', 'assembler', true, { circuit_board: 5, crystal_oscillator: 5 / 3 }, { computer: 10 / 3 }),
    computer_caterium: makeRecipe('computer_caterium', 'manufacturer', true, { circuit_board: 15, quickwire: 52.5, rubber: 22.5 }, { computer: 3.75 }),

    supercomputer_std: makeRecipe('supercomputer_std', 'manufacturer', false, { computer: 7.5, ai_limiter: 3.75, high_speed_connector: 5.625, plastic: 52.5 }, { supercomputer: 1.875 }),
    supercomputer_oc: makeRecipe('supercomputer_oc', 'assembler', true, { radio_control_unit: 6, cooling_system: 6 }, { supercomputer: 3 }),
    supercomputer_super_state: makeRecipe('supercomputer_super_state', 'manufacturer', true, { computer: 7.2, electromagnetic_control_rod: 2.4, battery: 24, wire: 60 }, { supercomputer: 2.4 }),

    radio_control_unit_std: makeRecipe('radio_control_unit_std', 'manufacturer', false, { aluminum_casing: 40, crystal_oscillator: 1.25, computer: 2.5 }, { radio_control_unit: 2.5 }),
    radio_control_unit_system: makeRecipe('radio_control_unit_system', 'manufacturer', true, { crystal_oscillator: 1.5, circuit_board: 15, aluminum_casing: 90, rubber: 45 }, { radio_control_unit: 4.5 }),
    radio_control_unit_connection: makeRecipe('radio_control_unit_connection', 'manufacturer', true, { heat_sink: 15, high_speed_connector: 7.5, quartz_crystal: 45 }, { radio_control_unit: 3.75 }),

    electromagnetic_control_rod_std: makeRecipe('electromagnetic_control_rod_std', 'assembler', false, { stator: 6, ai_limiter: 4 }, { electromagnetic_control_rod: 4 }),
    electromagnetic_control_rod_connection: makeRecipe('electromagnetic_control_rod_connection', 'assembler', true, { stator: 8, high_speed_connector: 4 }, { electromagnetic_control_rod: 8 }),

    turbo_motor_std: makeRecipe('turbo_motor_std', 'manufacturer', false, { cooling_system: 7.5, radio_control_unit: 3.75, motor: 7.5, rubber: 45 }, { turbo_motor: 1.875 }),
    turbo_motor_electric: makeRecipe('turbo_motor_electric', 'manufacturer', true, { motor: 6.5625, radio_control_unit: 8.4375, electromagnetic_control_rod: 4.6875, rotor: 6.5625 }, { turbo_motor: 2.8125 }),
    turbo_motor_pressure: makeRecipe('turbo_motor_pressure', 'manufacturer', true, { motor: 7.5, pressure_conversion_cube: 1.875, nitrogen_gas: 45, stator: 15 }, { turbo_motor: 3.75 }),

    // --- Quantum / Tier 9 ---
    reanimated_sam_std: makeRecipe('reanimated_sam_std', 'constructor', false, { sam: 120 }, { reanimated_sam: 30 }),
    sam_fluctuator_std: makeRecipe('sam_fluctuator_std', 'manufacturer', false, { reanimated_sam: 60, wire: 50, steel_pipe: 30 }, { sam_fluctuator: 10 }),
    diamonds_std: makeRecipe('diamonds_std', 'particle_accelerator', false, { coal: 600 }, { diamonds: 30 }, { power: 500, peakPower: 750 }),
    time_crystal_std: makeRecipe('time_crystal_std', 'particle_accelerator', false, { diamonds: 12 }, { time_crystal: 6 }, { power: 500, peakPower: 750 }),
    dark_matter_crystal_std: makeRecipe('dark_matter_crystal_std', 'particle_accelerator', false, { diamonds: 30, dark_matter_residue: 150 }, { dark_matter_crystal: 30 }, { power: 500, peakPower: 1500 }),
    ficsite_trigon_std: makeRecipe('ficsite_trigon_std', 'constructor', false, { ficsite_ingot: 10 }, { ficsite_trigon: 30 }),
    superposition_oscillator_std: makeRecipe('superposition_oscillator_std', 'quantum_encoder', false, { dark_matter_crystal: 30, crystal_oscillator: 5, alclad_aluminum_sheet: 45, excited_photonic_matter: 125 }, { superposition_oscillator: 5, dark_matter_residue: 125 }, { power: 1000, peakPower: 2000 }),
    neural_quantum_processor_std: makeRecipe('neural_quantum_processor_std', 'quantum_encoder', false, { time_crystal: 15, supercomputer: 3, ficsite_trigon: 45, excited_photonic_matter: 75 }, { neural_quantum_processor: 3, dark_matter_residue: 75 }, { power: 1000, peakPower: 2000 }),
    singularity_cell_std: makeRecipe('singularity_cell_std', 'manufacturer', false, { nuclear_pasta: 1, dark_matter_crystal: 20, iron_plate: 100, concrete: 200 }, { singularity_cell: 10 }),

    // --- Space Elevator Parts (Phases 1 - 5) ---
    smart_plating_std: makeRecipe('smart_plating_std', 'assembler', false, { reinforced_iron_plate: 2, rotor: 2 }, { smart_plating: 2 }),
    smart_plating_plastic: makeRecipe('smart_plating_plastic', 'manufacturer', true, { reinforced_iron_plate: 2.5, rotor: 2.5, plastic: 7.5 }, { smart_plating: 5 }),

    versatile_framework_std: makeRecipe('versatile_framework_std', 'assembler', false, { modular_frame: 2.5, steel_beam: 30 }, { versatile_framework: 5 }),
    versatile_framework_flexible: makeRecipe('versatile_framework_flexible', 'manufacturer', true, { modular_frame: 3.75, steel_beam: 22.5, rubber: 30 }, { versatile_framework: 7.5 }),

    automated_wiring_std: makeRecipe('automated_wiring_std', 'assembler', false, { stator: 2.5, cable: 50 }, { automated_wiring: 2.5 }),
    automated_wiring_high_speed: makeRecipe('automated_wiring_high_speed', 'manufacturer', true, { stator: 3.75, wire: 75, high_speed_connector: 1.875 }, { automated_wiring: 7.5 }),

    modular_engine_std: makeRecipe('modular_engine_std', 'manufacturer', false, { motor: 2, rubber: 15, smart_plating: 2 }, { modular_engine: 1 }),
    adaptive_control_unit_std: makeRecipe('adaptive_control_unit_std', 'manufacturer', false, { automated_wiring: 5, circuit_board: 5, heavy_modular_frame: 1, computer: 2 }, { adaptive_control_unit: 1 }),

    assembly_director_system_std: makeRecipe('assembly_director_system_std', 'assembler', false, { adaptive_control_unit: 1.5, supercomputer: 0.75 }, { assembly_director_system: 0.75 }),
    magnetic_field_generator_std: makeRecipe('magnetic_field_generator_std', 'assembler', false, { versatile_framework: 2.5, electromagnetic_control_rod: 1 }, { magnetic_field_generator: 1 }),
    thermal_propulsion_rocket_std: makeRecipe('thermal_propulsion_rocket_std', 'manufacturer', false, { modular_engine: 2.5, turbo_motor: 1, cooling_system: 3, fused_modular_frame: 1 }, { thermal_propulsion_rocket: 1 }),
    nuclear_pasta_std: makeRecipe('nuclear_pasta_std', 'particle_accelerator', false, { copper_powder: 100, pressure_conversion_cube: 0.5 }, { nuclear_pasta: 0.5 }, { power: 500, peakPower: 1500 }),

    biochemical_sculptor_std: makeRecipe('biochemical_sculptor_std', 'blender', false, { assembly_director_system: 0.5, ficsite_trigon: 40, water: 10 }, { biochemical_sculptor: 2 }),
    ballistic_warp_drive_std: makeRecipe('ballistic_warp_drive_std', 'manufacturer', false, { thermal_propulsion_rocket: 1, singularity_cell: 5, superposition_oscillator: 2, dark_matter_crystal: 40 }, { ballistic_warp_drive: 1 }),
    ai_expansion_server_std: makeRecipe('ai_expansion_server_std', 'quantum_encoder', false, { magnetic_field_generator: 4, neural_quantum_processor: 4, superposition_oscillator: 4, excited_photonic_matter: 100 }, { ai_expansion_server: 4, dark_matter_residue: 100 }, { power: 1000, peakPower: 2000 })
  };

  // Build RECIPES_BY_OUTPUT (primary output first, then alternates, then byproduct producers)
  const RECIPES_BY_OUTPUT = {};
  const DEFAULT_RECIPES = {};

  for (const r of Object.values(RECIPES)) {
    const outItem = r.outputItem;
    if (!RECIPES_BY_OUTPUT[outItem]) RECIPES_BY_OUTPUT[outItem] = [];
    RECIPES_BY_OUTPUT[outItem].push(r.id);
    if (!DEFAULT_RECIPES[outItem] && !r.isAlt) {
      DEFAULT_RECIPES[outItem] = r.id;
    }
  }
  // Ensure every craftable item has a default recipe even if only alt exists
  for (const [itemId, list] of Object.entries(RECIPES_BY_OUTPUT)) {
    if (!DEFAULT_RECIPES[itemId] && list.length > 0) {
      DEFAULT_RECIPES[itemId] = list[0];
    }
  }

  // Sensible default overrides for oil chain to avoid Polymer Resin dead-end defaults
  DEFAULT_RECIPES.heavy_oil_residue = 'heavy_oil_residue_alt';
  DEFAULT_RECIPES.fuel = 'fuel_diluted';
  DEFAULT_RECIPES.turbofuel = 'turbofuel_std';
  DEFAULT_RECIPES.rocket_fuel = 'rocket_fuel_nitro';

  const ITEM_PRESETS = [
    {
      id: 'hmf_10',
      labelKey: 'preset_hmf_10',
      targets: [{ item: 'heavy_modular_frame', rate: 10 }],
      selectedRecipes: {
        heavy_modular_frame: 'heavy_modular_frame_encased',
        encased_industrial_beam: 'encased_industrial_beam_pipe',
        modular_frame: 'modular_frame_steeled',
        reinforced_iron_plate: 'reinforced_iron_plate_stitched',
        steel_ingot: 'steel_ingot_solid',
        concrete: 'concrete_wet'
      }
    },
    {
      id: 'supercomputer_5',
      labelKey: 'preset_supercomputer_5',
      targets: [{ item: 'supercomputer', rate: 5 }],
      selectedRecipes: {
        supercomputer: 'supercomputer_oc',
        radio_control_unit: 'radio_control_unit_system',
        circuit_board: 'circuit_board_silicon',
        alumina_solution: 'alumina_solution_sloppy',
        aluminum_ingot: 'aluminum_ingot_pure'
      }
    },
    {
      id: 'turbo_motor_2',
      labelKey: 'preset_turbo_motor_2',
      targets: [{ item: 'turbo_motor', rate: 2 }],
      selectedRecipes: {
        turbo_motor: 'turbo_motor_std',
        rotor: 'rotor_steel',
        alumina_solution: 'alumina_solution_sloppy',
        aluminum_ingot: 'aluminum_ingot_pure'
      }
    },
    {
      id: 'phase4_starter',
      labelKey: 'preset_phase4_starter',
      targets: [
        { item: 'assembly_director_system', rate: 1 },
        { item: 'magnetic_field_generator', rate: 1 },
        { item: 'thermal_propulsion_rocket', rate: 0.5 },
        { item: 'nuclear_pasta', rate: 0.5 }
      ],
      selectedRecipes: {
        heavy_modular_frame: 'heavy_modular_frame_encased',
        encased_industrial_beam: 'encased_industrial_beam_pipe',
        steel_ingot: 'steel_ingot_solid',
        alumina_solution: 'alumina_solution_sloppy'
      }
    },
    {
      id: 'batteries_60',
      labelKey: 'preset_batteries_60',
      targets: [{ item: 'battery', rate: 60 }],
      selectedRecipes: {
        battery: 'battery_classic',
        alumina_solution: 'alumina_solution_sloppy',
        aluminum_ingot: 'aluminum_ingot_pure'
      }
    },
    {
      id: 'motors_20',
      labelKey: 'preset_motors_20',
      targets: [{ item: 'motor', rate: 20 }],
      selectedRecipes: {
        motor: 'motor_std',
        rotor: 'rotor_steel',
        steel_ingot: 'steel_ingot_solid'
      }
    }
  ];

  root.SatisPlaner = root.SatisPlaner || {};
  root.SatisPlaner.itemRecipes = {
    ITEMS,
    RECIPES,
    RECIPES_BY_OUTPUT,
    DEFAULT_RECIPES,
    ITEM_PRESETS
  };
})(window);
