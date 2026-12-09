import type { ValidateFunction } from "ajv/dist/2020";
import { defaultElectricityEnergySupplyName, defaultZoneName } from "~/mapping/common";
import { resolveState } from "~/stores/resolve";
import { unitValue } from "~/utils/units";
import { millimetresSquare } from "~/utils/units/area";
import { celsius } from "~/utils/units/temperature";
import { ajv } from "../schema/validator";
import { centimetre, metre, millimetre } from "../utils/units/length";
import type { FhsInputSchema } from "./fhsInputMapper";
import { mapFhsInputData } from "./fhsInputMapper";

const baseForm = {
	data: [],
	complete: true as const,
};

const expectedHouseInput: FhsInputSchema = {
	Appliances: {
		"Clothes_drying": "Not Installed",
		"Clothes_washing": "Not Installed",
		"Dishwasher": "Not Installed",
		"Freezer": "Not Installed",
		"Fridge": "Default",
		"Fridge-Freezer": "Default",
		"Hobs": "Default",
		"Oven": "Not Installed",
		"Microwave": "Not Installed",
		"Kettle": "Not Installed",
	},
	ColdWaterSource: {
		"mains water": {
			start_day: 0,
			temperatures: [3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7],
			time_series_step: 1,
		},
	},
	EnergySupply: {
		["mains elec"]: {
			fuel: "electricity",
			is_export_capable: true,
			power_limit_export: 50,
		},
	},
	Events: {},
	ExternalConditions: {
		shading_segments: [
			{ start360: 0, end360: 10 },
			{ start360: 10, end360: 20 },
			{ start360: 20, end360: 30 },
			{ start360: 30, end360: 40 },
			{ start360: 40, end360: 50 },
			{ start360: 50, end360: 60 },
			{
				start360: 60, end360: 70, shading: [
					{
						distance: 1,
						height: 2,
						type: "obstacle",
					},
				],
			},
			{
				start360: 70, end360: 80, shading: [
					{
						distance: 1,
						height: 2,
						type: "obstacle",
					},
				],
			},
			{
				start360: 80, end360: 90, shading: [
					{
						distance: 1,
						height: 2,
						type: "obstacle",
					},
				],
			},
			{ start360: 90, end360: 100 },
			{ start360: 100, end360: 110 },
			{ start360: 110, end360: 120 },
			{ start360: 120, end360: 130 },
			{ start360: 130, end360: 140 },
			{ start360: 140, end360: 150 },
			{ start360: 150, end360: 160 },
			{ start360: 160, end360: 170 },
			{ start360: 170, end360: 180 },
			{ start360: 180, end360: 190 },
			{ start360: 190, end360: 200 },
			{ start360: 200, end360: 210 },
			{ start360: 210, end360: 220 },
			{ start360: 220, end360: 230 },
			{ start360: 230, end360: 240 },
			{ start360: 240, end360: 250 },
			{ start360: 250, end360: 260 },
			{ start360: 260, end360: 270 },
			{ start360: 270, end360: 280 },
			{ start360: 280, end360: 290 },
			{ start360: 290, end360: 300 },
			{ start360: 300, end360: 310 },
			{ start360: 310, end360: 320 },
			{ start360: 320, end360: 330 },
			{ start360: 330, end360: 340 },
			{ start360: 340, end360: 350 },
			{ start360: 350, end360: 360 },
		],
	},
	General: {
		build_type: "house",
		storeys_in_dwelling: 2,
	},
	HeatingControlType: "SeparateTempControl",
	HotWaterDemand: {
		Shower: {
			"some-mixer-shower-name": {
				ColdWaterSource: "mains water",
				HotWaterSource: "hw cylinder",
				flowrate: 14,
				allow_low_flowrate: false,
				type: "MixerShower",
			},
			"some-mixer-shower-name-with-wwhrs": {
				ColdWaterSource: "mains water",
				HotWaterSource: "hw cylinder",
				flowrate: 14,
				allow_low_flowrate: false,
				type: "MixerShower",
				WWHRS: "WWHRS",
			},
		},
		Bath: {},
		Other: {
			"other": {
				flowrate: 8,
				ColdWaterSource: "mains water",
				HotWaterSource: "hw cylinder",
			},
		},
	},
	HotWaterSource: {
		"hw cylinder": {
			ColdWaterSource: "mains water",
			HeatSource: {
				"Heat pump 1": {
					name: "Heat pump 1",
					heater_position: 0.1,
					type: "HeatSourceWet",
					thermostat_position: 0.33,
					temp_flow_limit_upper: 30,
				},
			},
			daily_losses: 34,
			volume: 200,
			type: "StorageTank",
		},
	},
	InfiltrationVentilation: {
		Leaks: {
			ventilation_zone_height: 8,
			env_area: 320,
			test_pressure: "Standard",
			test_result: 4,
		},
		MechanicalVentilation: {
			"kitchen exhaust fan": {
				EnergySupply: "mains elec",
				design_outdoor_air_flow_rate: 55,
				vent_type: "Intermittent MEV",
				SFP: 1.5,
				mid_height_air_flow_path: 2,
				orientation360: 90,
				pitch: 90,
			},
		},
		Vents: {
			"only vent": {
				area_cm2: 75,
				mid_height_air_flow_path: 1.9,
				orientation360: 30,
				pitch: 90,
			},
		},
		ach_max_static_calcs: 2,
		altitude: 100,
		noise_nuisance: false,
		shield_class: "Shielded",
		terrain_class: "Suburban",
		ventilation_zone_base_height: 3,
	},
	KitchenExtractorHoodExternal: false,
	NumberOfBedrooms: 7,
	OnSiteGeneration: {},
	PartGcompliance: false,
	PartO_active_cooling_required: true,
	BuildingLength: 10,
	BuildingWidth: 20,
	NumberOfBathrooms: 1,
	NumberOfHabitableRooms: 4,
	NumberOfHotTappedRooms: 2,
	NumberOfUtilityRooms: 1,
	NumberOfWetRooms: 1,
	SpaceCoolSystem: {
		"some-air-conditioning-unit-name": {
			type: "AirConditioning",
			EnergySupply: "mains elec",
			cooling_capacity: 60,
			efficiency: 4,
			frac_convective: 0.2,
		},
	},
	SpaceHeatSystem: {
		"Wet distribution system": {
			"EnergySupply": "mains elec",
			"HeatSource": {
				"name": "Heat pump 1",
				"temp_flow_limit_upper": 30,
			},
			"Zone": "dwellingspace",
			"design_flow_rate": 200,
			"design_flow_temp": 40,
			"ecodesign_controller": {
				"ecodesign_control_class": 1,
			},
			"emitters": [
				{
					"product_reference": "UFH-123",
					"wet_emitter_type": "ufh",
					"emitter_floor_area": 50,
				},
				{
					"product_reference": "RAD-456",
					"wet_emitter_type": "radiator",
					"length": 4,
				},
				{
					"product_reference": "RAD-456",
					"wet_emitter_type": "radiator",
					"length": 4,
				},
			],
			"temp_diff_emit_dsgn": 5,
			"type": "WetDistribution",
			"variable_flow": false,
			"bypass_fraction_recirculated": 0.2,
		},
		"Warm Air Heater 1 (1)": {
			"HeatSource": {
				"name": "Heat pump 1",
				"temp_flow_limit_upper": 30,
			},
			"frac_convective": 0.8,
			"temp_diff_emit_dsgn": 15,
			"type": "WarmAir",
		},
		"Warm Air Heater 1 (2)": {
			"HeatSource": {
				"name": "Heat pump 1",
				"temp_flow_limit_upper": 30,
			},
			"frac_convective": 0.8,
			"temp_diff_emit_dsgn": 15,
			"type": "WarmAir",
		},
	},
	GroundFloorArea: 40,
	HeatSourceWet: {
		"Heat pump 1": {
			EnergySupply: defaultElectricityEnergySupplyName,
			type: "HeatPump",
			product_reference: "HP-456",
			is_heat_network: false,
			BufferTank: {
				daily_losses: 2.5,
				volume: 100,
				pump_fixed_flow_rate: 12,
				pump_power_at_flow_rate: 0.5,
			},
		},
	},
	WWHRS: {
		"WWHRS": {
			ColdWaterSource: "mains water",
			product_reference: "test-product-ref" },
	},
	Zone: {
		[defaultZoneName]: {
			BuildingElement: {
				"external wall 1 (wall)": {
					type: "BuildingElementOpaque",
					area: 20,
					areal_heat_capacity: "Very light",
					base_height: 1,
					height: 2.6,
					is_external_door: false,
					mass_distribution_class: "D: Mass equally distributed",
					orientation360: 30,
					u_value: 1,
					width: 3,
					pitch: 90,
					colour: "Intermediate",
					is_unheated_pitched_roof: false,
				},
				"ground-floor (floor)": {
					type: "BuildingElementGround",
					area: 40,
					total_area: 50,
					u_value: 1,
					thermal_resistance_floor_construction: 1,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "I: Mass concentrated at internal side",
					perimeter: 100,
					psi_wall_floor_junc: 0,
					thickness_walls: 0.08,
					floor_type: "Slab_no_edge_insulation",
				},
				"Suspended Floor (floor)": {
					type: "BuildingElementGround",
					area: 40,
					total_area: 50,
					u_value: 1,
					thermal_resistance_floor_construction: 1,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "I: Mass concentrated at internal side",
					perimeter: 100,
					psi_wall_floor_junc: 0,
					thickness_walls: 0.08,
					floor_type: "Suspended_floor",
					height_upper_surface: 0.1,
					area_per_perimeter_vent: 0.0001,
					thermal_resist_insul: 1,
					thermal_transm_walls: 1,
					smart_air_bricks: true,
					vents_open_during_airtightness_test: true,
				},
			},
			Lighting: {
				bulbs: [{
					count: 6,
					power: 5,
					efficacy: 120,
				}],
			},
			SpaceCoolSystem: "some-air-conditioning-unit-name",
			SpaceHeatSystem: ["Warm Air Heater 1", "Wet distribution system"],
			ThermalBridging: {},
			volume: 300,
			livingroom_area: 50,
			restofdwelling_area: 30,
		},
	},
};

const expectedFlatInput: FhsInputSchema = {
	Appliances: {
		"Clothes_drying": "Default",
		"Clothes_washing": "Not Installed",
		"Dishwasher": "Not Installed",
		"Freezer": "Not Installed",
		"Fridge": "Not Installed",
		"Fridge-Freezer": "Default",
		"Hobs": "Not Installed",
		"Oven": "Not Installed",
		"Microwave": "Not Installed",
		"Kettle": "Not Installed",
	},
	BuildingLength: 10,
	BuildingWidth: 20,
	ColdWaterSource: {
		["mains water"]: {
			start_day: 0,
			temperatures: [3.0, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7],
			time_series_step: 1,
		},
	},
	EnergySupply: {
		["mains elec"]: {
			fuel: "electricity",
			is_export_capable: false,
			ElectricBattery: {
				capacity: 12,
				charge_discharge_efficiency_round_trip: 1,
				battery_location: "inside",
				maximum_charge_rate_one_way_trip: 90,
				minimum_charge_rate_one_way_trip: 80,
				maximum_discharge_rate_one_way_trip: 20,
			},
			diverter: {
				HeatSource: "Heat pump 1",
			},
		},
		["diverter 1"]: {
			"fuel": "electricity",
			"is_export_capable": false,
			"priority": [
				"diverter",
			],
		},
	},
	Events: {},
	ExternalConditions: {
		shading_segments: [
			{
				start360: 0, end360: 10, shading: [
					{
						distance: 0.5,
						height: 1,
						type: "obstacle",
					},
				],
			},
			{
				start360: 10, end360: 20, shading: [
					{
						distance: 2,
						height: 5,
						type: "overhang",
					},
					{
						distance: 0.5,
						height: 1,
						type: "obstacle",
					},
				],
			},
			{
				start360: 20, end360: 30, shading: [
					{
						distance: 2,
						height: 5,
						type: "overhang",
					},
				],
			},
			{
				start360: 30, end360: 40, shading: [
					{
						distance: 2,
						height: 5,
						type: "overhang",
					},
				],
			},
			{ start360: 40, end360: 50 },
			{ start360: 50, end360: 60 },
			{ start360: 60, end360: 70 },
			{ start360: 70, end360: 80 },
			{ start360: 80, end360: 90 },
			{ start360: 90, end360: 100 },
			{ start360: 100, end360: 110 },
			{ start360: 110, end360: 120 },
			{ start360: 120, end360: 130 },
			{ start360: 130, end360: 140 },
			{ start360: 140, end360: 150 },
			{ start360: 150, end360: 160 },
			{ start360: 160, end360: 170 },
			{ start360: 170, end360: 180 },
			{ start360: 180, end360: 190 },
			{ start360: 190, end360: 200 },
			{ start360: 200, end360: 210 },
			{ start360: 210, end360: 220 },
			{ start360: 220, end360: 230 },
			{ start360: 230, end360: 240 },
			{ start360: 240, end360: 250 },
			{ start360: 250, end360: 260 },
			{ start360: 260, end360: 270 },
			{ start360: 270, end360: 280 },
			{ start360: 280, end360: 290 },
			{ start360: 290, end360: 300 },
			{ start360: 300, end360: 310 },
			{ start360: 310, end360: 320 },
			{ start360: 320, end360: 330 },
			{ start360: 330, end360: 340 },
			{ start360: 340, end360: 350 },
			{ start360: 350, end360: 360 },
		],
	},
	General: {
		build_type: "flat",
		storeys_in_building: 6,
		storeys_in_dwelling: 1,
	},
	HeatingControlType: "SeparateTempControl",
	HotWaterDemand: {
		Shower: {
			"mixer shower 1 name": {
				ColdWaterSource: "mains water",
				HotWaterSource: "hw cylinder",
				flowrate: 14,
				allow_low_flowrate: false,
				type: "MixerShower",
			},
			"mixer shower 2 name": {
				ColdWaterSource: "mains water",
				HotWaterSource: "hw cylinder",
				flowrate: 12,
				allow_low_flowrate: false,
				type: "MixerShower",
			},
			"electric shower 1 name": {
				ColdWaterSource: "mains water",
				rated_power: 20,
				EnergySupply: "mains elec",
				type: "InstantElecShower",
			},
		},
		Bath: {
			"small bath name": {
				ColdWaterSource: "mains water",
				size: 80,
				HotWaterSource: "hw cylinder",
			},
			"medium bath name": {
				ColdWaterSource: "mains water",
				size: 180,
				HotWaterSource: "hw cylinder",
			},
			"large bath name": {
				ColdWaterSource: "mains water",
				size: 400,
				HotWaterSource: "hw cylinder",
			},
		},
		Other: {
			"kitchen sink name": {
				ColdWaterSource: "mains water",
				flowrate: 7.4,
				HotWaterSource: "hw cylinder",
			},
			"bathroom basin name": {
				ColdWaterSource: "mains water",
				flowrate: 6.4,
				HotWaterSource: "hw cylinder",
			},
			"cloakroom basin name": {
				ColdWaterSource: "mains water",
				flowrate: 6.4,
				HotWaterSource: "hw cylinder",
			},
		},
	},
	HotWaterSource: {
		"hw cylinder": {
			ColdWaterSource: "mains water",
			HeatSource: {
				["Heat pump 1"]: {
					name: "Heat pump 1",
					heater_position: 0.1,
					type: "HeatSourceWet",
					thermostat_position: 0.33,
					temp_flow_limit_upper: 10,
				},
			},
			daily_losses: 10,
			volume: 80,
			type: "StorageTank",
			primary_pipework: [{
				internal_diameter_mm: 15,
				external_diameter_mm: 22,
				length: 5,
				insulation_thickness_mm: 13,
				insulation_thermal_conductivity: 0.035,
				surface_reflectivity: true,
				pipe_contents: "water",
				location: "internal",
			},
			{
				internal_diameter_mm: 28,
				external_diameter_mm: 28,
				length: 32,
				insulation_thickness_mm: 13,
				insulation_thermal_conductivity: 0.040,
				surface_reflectivity: false,
				pipe_contents: "glycol25",
				location: "external",
			}],
		},
	},
	InfiltrationVentilation: {
		Leaks: {
			ventilation_zone_height: 1,
			env_area: 5,
			test_pressure: "Pulse test only",
			test_result: 10,
		},
		MechanicalVentilation: {
			"mvhr vent 1 name": {
				product_reference: "1000",
				EnergySupply: "mains elec",
				installed_under_approved_scheme: true,
				design_outdoor_air_flow_rate: 17,
				vent_type: "MVHR",
				mvhr_location: "inside",
				ductwork: [{
					cross_section_shape: "circular",
					duct_type: "supply",
					internal_diameter_mm: 50,
					external_diameter_mm: 55,
					insulation_thermal_conductivity: 1,
					insulation_thickness_mm: 5,
					length: 4,
					reflective: true,
				}],
				position_intake: {
					mid_height_air_flow_path: 1.5,
					orientation360: 80,
					pitch: 10,
				},
				position_exhaust: {
					mid_height_air_flow_path: 1.5,
					orientation360: 90,
					pitch: 10,
				},
				measured_fan_power: 12.26,
				measured_air_flow_rate: 37,
			},
			"mvhr vent 2 name": {
				product_reference: "1000",
				EnergySupply: "mains elec",
				design_outdoor_air_flow_rate: 3,
				vent_type: "MVHR",
				measured_air_flow_rate: 37,
				measured_fan_power: 12.26,
				mvhr_location: "outside",
				ductwork: [],
				position_exhaust: {
					mid_height_air_flow_path: 1.5,
					orientation360: 90,
					pitch: 10,
				},
				position_intake: {
					mid_height_air_flow_path: 1.5,
					orientation360: 80,
					pitch: 10,
				},
				installed_under_approved_scheme: true,
			},
			"centralised MEV name": {
				product_reference: "1000",
				EnergySupply: "mains elec",
				installed_under_approved_scheme: true,
				vent_type: "Centralised continuous MEV",
				measured_air_flow_rate: 37,
				measured_fan_power: 12.26,
				design_outdoor_air_flow_rate: 8,
				mid_height_air_flow_path: 2,
				orientation360: 90,
				pitch: 90,
			},
		},
		Vents: {
			"only vent": {
				area_cm2: 75,
				mid_height_air_flow_path: 1.9,
				orientation360: 30,
				pitch: 45,
			},
		},
		ach_max_static_calcs: 2,
		altitude: 30,
		noise_nuisance: true,
		shield_class: "Normal",
		terrain_class: "OpenField",
		ventilation_zone_base_height: 1,
	},
	KitchenExtractorHoodExternal: true,
	NumberOfBedrooms: 2,
	OnSiteGeneration: {
		"pv system 1": {
			EnergySupply: "mains elec",
			peak_power: 2,
			ventilation_strategy: "moderately_ventilated",
			pitch: 15,
			orientation360: 90,
			base_height: 1,
			height: 0.4,
			width: 0.5,
			inverter_peak_power_ac: 3,
			inverter_peak_power_dc: 3.8,
			inverter_is_inside: true,
			inverter_type: "optimised_inverter",
			type: "PhotovoltaicSystem",
			shading: [{
				distance: 2,
				height: 5,
				type: "obstacle",
				transparency: 0,
			}],
		},
	},
	PartGcompliance: false,
	PartO_active_cooling_required: true,
	NumberOfBathrooms: 1,
	NumberOfHabitableRooms: 4,
	NumberOfHotTappedRooms: 2,
	NumberOfUtilityRooms: 1,
	NumberOfWetRooms: 2,
	SpaceCoolSystem: {
		"some-air-conditioning-unit-name-1": {
			type: "AirConditioning",
			EnergySupply: "mains elec",
			cooling_capacity: 60,
			efficiency: 4,
			frac_convective: 0.2,
		},
		"some-air-conditioning-unit-name-2": {
			type: "AirConditioning",
			EnergySupply: "mains elec",
			cooling_capacity: 60,
			efficiency: 4,
			frac_convective: 0.2,
		},
	},
	SpaceHeatSystem: {
		"UFH System": {
			"EnergySupply": "mains elec",
			"HeatSource": {
				"name": "Heat pump 1",
				"temp_flow_limit_upper": 18,
			},
			"Zone": "dwellingspace",
			"design_flow_rate": 200,
			"design_flow_temp": 40,
			"ecodesign_controller": {
				"ecodesign_control_class": 1,
			},
			"emitters": [
				{
					"product_reference": "UFH-123",
					"wet_emitter_type": "ufh",
					"emitter_floor_area": 50,
				},
			],
			"temp_diff_emit_dsgn": 5,
			"type": "WetDistribution",
			"variable_flow": false,
			"bypass_fraction_recirculated": 0.2,
		},
		"Warm Air Heater 1 (1)": {
			"HeatSource": {
				"name": "Heat pump 1",
				"temp_flow_limit_upper": 18,
			},
			"frac_convective": 0.8,
			"temp_diff_emit_dsgn": 15,
			"type": "WarmAir",
		},
		"Warm Air Heater 1 (2)": {
			"HeatSource": {
				"name": "Heat pump 1",
				"temp_flow_limit_upper": 18,
			},
			"frac_convective": 0.8,
			"temp_diff_emit_dsgn": 15,
			"type": "WarmAir",
		},
	},
	GroundFloorArea: 60,
	HeatSourceWet: {
		"Heat pump 1": {
			EnergySupply: defaultElectricityEnergySupplyName,
			type: "HeatPump",
			product_reference: "HP-456",
			is_heat_network: false,
			BufferTank: {
				daily_losses: 1.5,
				volume: 150,
				pump_fixed_flow_rate: 15,
				pump_power_at_flow_rate: 0.3,
			},
		},
	},
	Zone: {
		[defaultZoneName]: {
			BuildingElement: {
				"ground floor 1 (floor)": {
					type: "BuildingElementGround",
					area: 12,
					total_area: 20,
					u_value: 5,
					thermal_resistance_floor_construction: 2,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "E: Mass concentrated at external side",
					perimeter: 40,
					edge_insulation: [{
						edge_thermal_resistance: 2.4,
						type: "horizontal",
						width: 0.32,
					}],
					psi_wall_floor_junc: 0,
					thickness_walls: 0.8,
					floor_type: "Slab_edge_insulation",
				},
				"ground floor 2 (floor)": {
					type: "BuildingElementGround",
					area: 26,
					total_area: 30,
					depth_basement_floor: 2,
					u_value: 5,
					thermal_resistance_floor_construction: 2,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "D: Mass equally distributed",
					perimeter: 21,
					thermal_resist_walls_base: 3,
					psi_wall_floor_junc: 0,
					thickness_walls: 0.04,
					floor_type: "Heated_basement",
				},
				"internal floor 1 (floor)": {
					type: "BuildingElementAdjacentUnconditionedSpace_Simple",
					area: 6,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "IE: Mass divided over internal and external side",
					thermal_resistance_unconditioned_space: 1,
					pitch: 180,
					u_value: 0.5,
				},
				"internal floor 2 (floor)": {
					type: "BuildingElementAdjacentConditionedSpace",
					area: 4,
					u_value: 0.5,
					areal_heat_capacity: "Medium",
					mass_distribution_class: "M: Mass concentrated inside",
					pitch: 180,
					is_adjacent_space_within_dwelling: true,
				},
				"exposed floor 1 (floor)": {
					height: 5,
					width: 2,
					base_height: 1,
					area: 10,
					areal_heat_capacity: "Medium",
					mass_distribution_class: "D: Mass equally distributed",
					pitch: 180,
					u_value: 0.1,
					type: "BuildingElementOpaque",
					is_external_door: false,
					is_unheated_pitched_roof: false,
				},
				"party wall 1 (wall)": {
					area: 15,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "E: Mass concentrated at external side",
					pitch: 90,
					type: "BuildingElementPartyWall",
					u_value_whole_wall: 1,
					thermal_resistance_construction: 2.5,
					party_wall_cavity_type: "solid",
				},
				"external wall 1 (wall)": {
					type: "BuildingElementOpaque",
					area: 20,
					areal_heat_capacity: "Light",
					base_height: 1,
					height: 2.6,
					is_external_door: false,
					mass_distribution_class: "D: Mass equally distributed",
					orientation360: 30,
					width: 3,
					pitch: 45,
					is_unheated_pitched_roof: false,
					colour: "Light",
					u_value: 1,
				},
				"internal wall 1 (wall)": {
					area: 15,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "I: Mass concentrated at internal side",
					pitch: 90,
					type: "BuildingElementAdjacentConditionedSpace",
					u_value: 1,
					is_adjacent_space_within_dwelling: true,
				},
				"front door (door)": {
					area: 3.12,
					areal_heat_capacity: "Light",
					base_height: 1,
					colour: "Intermediate",
					height: 2.6,
					is_external_door: true,
					mass_distribution_class: "I: Mass concentrated at internal side",
					orientation360: 30,
					pitch: 45,
					type: "BuildingElementOpaque",
					is_unheated_pitched_roof: false,
					u_value: 10,
					width: 1.2,
				},
				"external glazed door (door)": {
					base_height: 0.2,
					frame_area_fraction: 0.3,
					g_value: 0.5,
					height: 3,
					orientation360: 30,
					pitch: 45,
					security_risk: false,
					shading: [
						{
							type: "overhang",
							depth: 10,
							distance: 9,
						},
						{
							type: "sidefinleft",
							depth: 8,
							distance: 7,
						},
						{
							type: "sidefinright",
							depth: 6,
							distance: 5,
						},
						{
							type: "obstacle",
							transparency: 0.2,
							distance: 2,
							height: 1,
						},
						// {
						// 	type: "reveal",
						// 	depth: 200,
						// 	distance: 100,
						// },
					],
					type: "BuildingElementTransparent",
					u_value: 10,
					width: 1,
					window_part_list: [
						{
							free_area_height: 2,
							max_window_open_area: 3,
							mid_height: 3,
						},
					],
				},
				"wall to garage (wall)": {
					area: 20,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "D: Mass equally distributed",
					pitch: 90,
					thermal_resistance_unconditioned_space: 2.5,
					type: "BuildingElementAdjacentUnconditionedSpace_Simple",
					u_value: 1,
				},
				"roof 1": {
					pitch: 20,
					orientation360: 180,
					height: 2.5,
					width: 10,
					base_height: 0,
					area: 25,
					u_value: 0.1,
					colour: "Dark",
					areal_heat_capacity: "Very light",
					mass_distribution_class: "I: Mass concentrated at internal side",
					type: "BuildingElementOpaque",
					is_external_door: false,
					is_unheated_pitched_roof: false,
				},
				"bathroom door (door)": {
					area: 1.4,
					areal_heat_capacity: "Light",
					mass_distribution_class: "IE: Mass divided over internal and external side",
					pitch: 90,
					type: "BuildingElementAdjacentConditionedSpace",
					u_value: 1,
					is_adjacent_space_within_dwelling: false, // we're assuming all doors are to an outside corridor for now
				},
				"door to garage (door)": {
					area: 1.4,
					areal_heat_capacity: "Very light",
					mass_distribution_class: "IE: Mass divided over internal and external side",
					pitch: 90,
					thermal_resistance_unconditioned_space: 2.5,
					type: "BuildingElementAdjacentUnconditionedSpace_Simple",
					u_value: 1,
				},
				"bedroom window (window)": {
					type: "BuildingElementTransparent",
					pitch: 45,
					orientation360: 30,
					height: 2,
					width: 2,
					base_height: 1,
					u_value: 0.1,
					g_value: 0.2,
					security_risk: true,
					frame_area_fraction: 0.2, // inverse openingToFrameRatio (1 - 0.8)
					window_part_list: [
						{
							free_area_height: 1,
							max_window_open_area: 1,
							mid_height: 1,
						},
					],
					shading: [
						{
							type: "overhang",
							depth: 10,
							distance: 9,
						},
						{
							type: "sidefinleft",
							depth: 8,
							distance: 7,
						},
						{
							type: "sidefinright",
							depth: 6,
							distance: 5,
						},
						{
							type: "obstacle",
							transparency: 0.2,
							distance: 2,
							height: 1,
						},
						// {
						// 	type: "reveal",
						// 	depth: 200,
						// 	distance: 100,
						// },
					],
				},
			},
			SpaceCoolSystem: [
				"some-air-conditioning-unit-name-1",
				"some-air-conditioning-unit-name-2",
			],
			SpaceHeatSystem: ["Warm Air Heater 1", "UFH System"],
			ThermalBridging: {
				"linear thermal bridge (bridge)": {
					junction_type: "E3",
					length: 1.2,
					linear_thermal_transmittance: 0.03,
					type: "ThermalBridgeLinear",
				},
				"point thermal bridge 1 (bridge)": {
					heat_transfer_coeff: 0.045,
					type: "ThermalBridgePoint",
				},
				"point thermal bridge 2 (bridge)": {
					heat_transfer_coeff: 0.035,
					type: "ThermalBridgePoint",
				},
				"point thermal bridge 3 (bridge)": {
					heat_transfer_coeff: 0.067,
					type: "ThermalBridgePoint",
				},
			},
			Lighting: {
				bulbs: [{
					count: 5,
					power: 5,
					efficacy: 120,
				}],
			},
			volume: 550,
			livingroom_area: 80,
			restofdwelling_area: 20,
		},
	},
};

// custom vitest matcher so we can get more useful JSON validation errors
expect.extend({
	toPassJsonSchema(isValid: boolean, validator: ValidateFunction<unknown>) {
		const errors = validator.errors?.map(({ keyword, instancePath, schemaPath, message }) => `${message} (${keyword}; ${instancePath}; ${schemaPath})`).join("; ");
		return {
			message: () => isValid ? "" : `JSON validation errors: ${errors}`,
			pass: isValid,
		};
	},
});

describe("FHS input mapper", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => store.$reset());

	it("maps input state with a build type of house to an FHS input request", () => {
		// Arrange
		const externalWallId = "c846a753-51ac-43c8-b6a8-823cab609d5e";
		const dwellingDetails: DwellingDetails = {
			generalSpecifications: {
				...baseForm,
				data: {
					typeOfDwelling: "house",
					storeysInDwelling: 2,
					numOfBedrooms: 7,
					numOfBathrooms: 1,
					numOfHabitableRooms: 4,
					numOfRoomsWithTappingPoints: 2,
					numOfWetRooms: 1,
					numOfUtilityRooms: 1,
					buildingLength: 10,
					buildingWidth: 20,
					fuelType: ["electricity"],
					canExportToGrid: "yes",
					maxPowerExported: { amount: 50, unit: "kilowatt" },
					isPartGCompliant: false,
					partOActiveCoolingRequired: true,
				},
			},
			shading: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "Tree",
						startAngle: 60,
						endAngle: 90,
						objectType: "obstacle",
						height: 2,
						distance: 1,
					},
				}],
			},
			externalFactors: {
				...baseForm,
				data: {
					altitude: 100,
					typeOfExposure: "Shielded",
					terrainType: "Suburban",
					noiseNuisance: false,
				},
			},
			appliances: {
				...baseForm,
				data: {
					applianceType: ["Fridge", "Fridge-Freezer", "Hobs"],
					kitchenExtractorHoodExternal: false,
				},
			},
		};

		const infiltrationAndVentilation: InfiltrationAndVentilation = {
			mechanicalVentilation: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "kitchen exhaust fan",
						name: "kitchen exhaust fan",
						typeOfMechanicalVentilationOptions: "Intermittent MEV",
						airFlowRate: {
							amount: 55,
							unit: "cubic metres per hour",
						},
						specificFanPower: 1.5,
						midHeightOfAirFlowPath: 2,
						associatedItemId: "none",
						hasAssociatedItem: false,
						pitch: 90,
						orientation: 90,
					},
				}],
			},
			ductwork: {
				...baseForm, // skipping ductwork as our mechanical ventilation isn't an MVHR
			},
			vents: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "only vent",
						associatedItemId: externalWallId,
						effectiveVentilationArea: unitValue(7500, millimetresSquare),
						openingRatio: 0.2,
						midHeightOfZone: 1.9,
						hasAssociatedItem: true,
					},
				}],
			},
			naturalVentilation: {
				...baseForm,
				data: {
					ventilationZoneHeight: 8,
					dwellingEnvelopeArea: 320,
					baseHeightOfVentilationZone: 3,
					maxRequiredAirChangeRate: 2.1,
				},
			},
			airPermeability: {
				...baseForm,
				data: {
					testPressure: "Standard",
					airTightnessTestResult: 4,
					smartAirBricksOpen: true,
				},
			},
		};

		const dwellingFabric: DwellingFabric = {
			dwellingSpaceZoneParameters: {
				...baseForm,
				data: {
					volume: 300,
					livingZoneArea: 50,
					groundFloorArea: 40,
					restOfDwellingArea: 30,
					// spaceHeatingSystemForThisZone: "Wet distribution system",
					// spaceCoolingSystemForThisZone: [{
					// 	name: "some-aircon-unit-name",
					// }],
					// spaceHeatControlSystemForThisZone: []
				},
			},
			dwellingSpaceLighting: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "Bulb 1",
						numberOfBulbs: 6,
						power: 5,
						efficacy: 120,
					},
				}],
			},
			dwellingSpaceFloors: {
				dwellingSpaceGroundFloor: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							id: "f4ef5b62-d7b5-4c3c-be29-e3d98876ff22",
							name: "ground-floor",
							surfaceArea: 40,
							totalArea: 50,
							uValue: 1,
							thermalResistance: 1,
							arealHeatCapacity: "Very light",
							massDistributionClass: "I",
							perimeter: 100,
							thicknessOfWalls: unitValue(80, millimetre),
							typeOfGroundFloor: "Slab_no_edge_insulation",
						},
					},
					{
						...baseForm,
						data: {
							id: "a0209d6e-b8de-4bc0-a760-4c6f19932657",
							name: "Suspended Floor",
							surfaceArea: 40,
							totalArea: 50,
							uValue: 1,
							thermalResistance: 1,
							arealHeatCapacity: "Very light",
							massDistributionClass: "I",
							perimeter: 100,
							thicknessOfWalls: unitValue(80, millimetre),
							typeOfGroundFloor: "Suspended_floor",
							heightOfFloorUpperSurface: 100,
							underfloorSpaceThermalResistance: 1,
							thermalTransmittanceOfWallsAboveGround: 1,
							ventilationOpeningsArea: 100,
							smartAirBricks: true,
						},
					}],
				},
				dwellingSpaceInternalFloor: {
					...baseForm,
				},
				dwellingSpaceExposedFloor: {
					...baseForm,
				},
				dwellingSpaceFloorAboveUnheatedBasement: {
					...baseForm,
				},
				dwellingSpaceFloorOfHeatedBasement: {
					...baseForm,
				},
				dwellingSpacePartyFloor: {
					...baseForm,
				},
			},
			dwellingSpaceWalls: {
				dwellingSpaceExternalWall: {
					...baseForm,
					data: [
						{
							...baseForm,
							data: {
								id: externalWallId,
								name: "external wall 1",
								pitchOption: "custom",
								pitch: 90,
								orientation: 30,
								height: 2.6,
								length: 3,
								elevationalHeight: 1,
								surfaceArea: 20,
								uValue: 1,
								colour: "Intermediate",
								arealHeatCapacity: "Very light",
								massDistributionClass: "D",
							},
						},
					],
				},
				dwellingSpaceInternalWall: {
					...baseForm,
				},
				dwellingSpacePartyWall: {
					...baseForm,
				},
				dwellingSpaceWallToUnheatedSpace: {
					...baseForm,
				},
				dwellingSpaceWallOfHeatedBasement: {
					...baseForm,
				},
			},
			dwellingSpaceRoofs: {
				...baseForm,
			},
			dwellingSpaceDoors: {
				dwellingSpaceExternalUnglazedDoor: {
					...baseForm,
				},
				dwellingSpaceExternalGlazedDoor: {
					...baseForm,
				},
				dwellingSpaceInternalDoor: {
					...baseForm,
				},
			},
			dwellingSpaceWindows: {
				...baseForm,
			},
			dwellingSpaceThermalBridging: {
				dwellingSpaceLinearThermalBridges: {
					...baseForm,
				},
				dwellingSpacePointThermalBridges: {
					...baseForm,
				},
			},
		};

		const spaceHeating: SpaceHeating = {
			heatNetworks: {
				...baseForm,
			},
			heatSource: {
				...baseForm,
				complete: true,
				data: [{
					data: {
						id: "HP-1",
						name: "Heat pump 1",
						typeOfHeatSource: "heatPump",
						typeOfHeatPump: "airSource",
						productReference: "HP-456",
						maxFlowTemp: unitValue(30, celsius),
						hasBufferTank: true,
						bufferTankDailyEnergyLoss: unitValue(2.5, "kilowatt-hour"),
						bufferTankVolume: unitValue(100, "litres"),
						bufferTankPumpFlowRate: unitValue(12, "litres per minute"),
						bufferTankPumpPower: unitValue(0.5, "kilowatt"),
					},
					complete: true,
				}],
			},
			heatEmitters: {
				...baseForm,
				data: [{
					data: {
						typeOfHeatEmitter: "wetDistributionSystem",
						id: "Wet distribution system-id",
						name: "Wet distribution system",
						heatSource: "HP-1",
						designFlowRate: 200,
						hasVariableFlowRate: false,
						percentageRecirculated: 20,
						emitters: [
							{
								name: "Underfloor heating 1",
								id: "ufh1",
								productReference: "UFH-123",
								typeOfHeatEmitter: "underFloorHeating",
								areaOfUnderFloorHeating: 50,
							},
							{
								typeOfHeatEmitter: "radiator",
								id: "rad1",
								productReference: "RAD-456",
								numOfRadiators: 2,
								length: {
									unit: "metres",
									amount: 4,
								},
							},
						],
						designTempDiffAcrossEmitters: 5,
						designFlowTemp: 40,
						ecoDesignControllerClass: "1",
						heatingRank: 2,

					},
					complete: true,
				},
				{
					data: {
						id: "wah1",
						name: "Warm Air Heater 1",
						typeOfHeatEmitter: "warmAirHeater",
						convectionFraction: 0.8,
						numOfWarmAirHeaters: 2,
						designTempDiffAcrossEmitters: 15,
						heatSource: "HP-1",
						heatingRank: 1,
					},
					complete: true,
				},
				],

			},
			heatingControls: {
				...baseForm,
				data: [{
					data: {
						name: "Heating Controls 1",
						heatingControlType: "separateTemperatureControl",
					}, complete: true,
				}],
				complete: true,
			},
		};

		const cooling: Cooling = {
			airConditioning: {
				...baseForm,
				data: [{
					data: {
						name: "some-air-conditioning-unit-name",
						coolingCapacity: 60,
						seasonalEnergyEfficiencyRatio: 4,
						convectionFraction: 0.2,
					},
					complete: true,
				}],
			},
		};

		const domesticHotWater: DomesticHotWater = {
			heatSources: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "dhwHP-1",
						heatSourceId: "HP-1",
						isExistingHeatSource: true,
						coldWaterSource: "mainsWater",
					},
				},
				],
			},
			wwhrs: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "8369926e-41fb-45a3-8c55-fbe729e0419a",
						name: "WWHRS",
						coldWaterSource: "mainsWater",
						productReference: "test-product-ref",
					},
				}],
			},
			preheatedWaterStorage: {
				...baseForm,
			},
			waterStorage: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "some-hot-water-cyclinder",
						name: "hw cylinder",
						storageCylinderVolume: {
							amount: 200,
							unit: "litres" as const,
						},
						dailyEnergyLoss: 34,
						typeOfWaterStorage: "hotWaterCylinder",
						areaOfHeatExchanger: 2.5,
						heaterPosition: 0.1,
						thermostatPosition: 0.33,
						coldWaterSource: "mainsWater",
					},
				}],
			},
			hotWaterOutlets: {
				...baseForm,
				data: [
					{
						...baseForm,
						data: {
							id: "some-mixer-shower-id",
							name: "some-mixer-shower-name",
							flowRate: 14,
							typeOfHotWaterOutlet: "mixedShower",
							coldWaterSource: "mainsWater",
							wwhrs: false as const,
							isAirPressureShower: false as const,
						},
					},
					{
						...baseForm,
						data: {
							id: "some-mixer-shower-wwhrs-id",
							name: "some-mixer-shower-name-with-wwhrs",
							flowRate: 14,
							typeOfHotWaterOutlet: "mixedShower",
							coldWaterSource: "mainsWater",
							wwhrs: true as const,
							associatedWwhrs: "8369926e-41fb-45a3-8c55-fbe729e0419a",
							isAirPressureShower: false as const,
						},
					},
					{
						...baseForm,
						data: {
							id: "some-mixer-shower-id",
							name: "other",
							flowRate: 8,
							typeOfHotWaterOutlet: "otherHotWaterOutlet",
							coldWaterSource: "mainsWater",
						},
					},
				],
			},
			pipework: {
				...baseForm,
			},
		};

		const pvAndBatteries: PvAndBatteries = {
			pvs: {
				...baseForm,
			},
			electricBattery: {
				...baseForm,
			},
			diverters: {
				...baseForm,
			},
		};

		store.$state = {
			dwellingDetails,
			domesticHotWater,
			dwellingFabric,
			infiltrationAndVentilation,
			cooling,
			spaceHeating,
			pvAndBatteries,
		};

		const expectedResult: FhsInputSchema = expectedHouseInput;

		// Act
		const fhsInputData = mapFhsInputData(resolveState(store.$state));

		// Assert
		expect(fhsInputData).toBeDefined();
		expect(fhsInputData).toEqual(expectedResult);
	});

	it("maps input state with a build type of flat to an FHS input request", () => {
		// Arrange
		const externalWallId = "c846a753-51ac-43c8-b6a8-823cab609d5e";
		const internalWallId = "743eb2b5-fc43-46ec-acf3-4d0b6eb173b3";

		const dwellingDetails: DwellingDetails = {
			generalSpecifications: {
				...baseForm,
				data: {
					typeOfDwelling: "flat",
					storeysInDwelling: 1,
					storeysInBuilding: 6,
					numOfBedrooms: 2,
					numOfBathrooms: 1,
					numOfHabitableRooms: 4,
					numOfRoomsWithTappingPoints: 2,
					numOfWetRooms: 2,
					numOfUtilityRooms: 1,
					buildingLength: 10,
					buildingWidth: 20,
					fuelType: ["electricity"],
					canExportToGrid: "no_generation",
					isPartGCompliant: false,
					partOActiveCoolingRequired: true,
				},
			},
			shading: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "tree house",
						startAngle: 10,
						endAngle: 40,
						objectType: "overhang",
						height: 5,
						distance: 2,
					},
				},
				{
					...baseForm,
					data: {
						name: "obstacle",
						startAngle: 1,
						endAngle: 12,
						objectType: "obstacle",
						height: 1,
						distance: 0.5,
					},
				}],
			},
			externalFactors: {
				...baseForm,
				data: {
					altitude: 30,
					typeOfExposure: "Normal",
					terrainType: "OpenField",
					noiseNuisance: true,
				},
			},
			appliances: {
				...baseForm,
				data: {
					applianceType: ["Clothes_drying", "Fridge-Freezer"],
					kitchenExtractorHoodExternal: true,
				},
			},
		};

		const infiltrationAndVentilation: InfiltrationAndVentilation = {
			mechanicalVentilation: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "mvhr vent 1 id",
						name: "mvhr vent 1 name",
						typeOfMechanicalVentilationOptions: "MVHR",
						airFlowRate: {
							amount: 17,
							unit: "cubic metres per hour",
						},
						mvhrLocation: "inside" as const,
						mvhrEfficiency: 1,
						productReference: "1000",
						midHeightOfAirFlowPathForExhaust: 1.5,
						orientationOfExhaust: 90,
						pitchOfExhaust: 10,
						midHeightOfAirFlowPathForIntake: 1.5,
						orientationOfIntake: 80,
						pitchOfIntake: 10,
						installedUnderApprovedScheme: true,
						measuredFanPowerAndAirFlowRateKnown: true,
						measuredAirFlowRate: 37,
						measuredFanPower: 12.26,
						associatedItemId: "none",
						hasAssociatedItem: false,
						pitch: 90,
						orientation: 180,
					} as MechanicalVentilationData,
				},
				{
					...baseForm,
					data: {
						id: "mvhr vent 2 id",
						name: "mvhr vent 2 name",
						typeOfMechanicalVentilationOptions: "MVHR",
						airFlowRate: {
							amount: 3,
							unit: "cubic metres per hour",
						},
						mvhrLocation: "outside" as const,
						mvhrEfficiency: 0,
						productReference: "1000",
						midHeightOfAirFlowPathForExhaust: 1.5,
						orientationOfExhaust: 90,
						pitchOfExhaust: 10,
						midHeightOfAirFlowPathForIntake: 1.5,
						orientationOfIntake: 80,
						pitchOfIntake: 10,
						installedUnderApprovedScheme: true,
						measuredFanPowerAndAirFlowRateKnown: true,
						measuredAirFlowRate: 37,
						measuredFanPower: 12.26,
						associatedItemId: "none",
						hasAssociatedItem: false,
						pitch: 90,
						orientation: 180,
					} as MechanicalVentilationData,
				},
				{
					...baseForm,
					data: {
						id: "centralised MEV id",
						name: "centralised MEV name",
						typeOfMechanicalVentilationOptions: "Centralised continuous MEV",
						airFlowRate: {
							amount: 8,
							unit: "cubic metres per hour",
						},
						productReference: "1000",
						installedUnderApprovedScheme: true,
						measuredFanPowerAndAirFlowRateKnown: true,
						measuredAirFlowRate: 37,
						measuredFanPower: 12.26,
						associatedItemId: "none",
						hasAssociatedItem: false,
						pitch: 90,
						orientation: 90,
						midHeightOfAirFlowPath: 2,
					} as MechanicalVentilationData,
				}],
			},
			ductwork: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "ductwork 1",
						mvhrUnit: "mvhr vent 1 name",
						ductType: "supply",
						ductworkCrossSectionalShape: "circular" as const,
						internalDiameterOfDuctwork: 50,
						externalDiameterOfDuctwork: 55,
						insulationThickness: 5,
						lengthOfDuctwork: 4,
						thermalInsulationConductivityOfDuctwork: 1,
						surfaceReflectivity: true,
					},
				}],
			},
			vents: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "only vent",
						associatedItemId: externalWallId,
						effectiveVentilationArea: unitValue(7500, millimetresSquare),
						openingRatio: 0.2,
						midHeightOfZone: 1.9,
						hasAssociatedItem: true,
					},
				}],
			},
			naturalVentilation: {
				...baseForm,
				data: {
					ventilationZoneHeight: 1,
					dwellingEnvelopeArea: 5,
					baseHeightOfVentilationZone: 1,
					maxRequiredAirChangeRate: 2,
				},
			},
			airPermeability: {
				...baseForm,
				data: {
					testPressure: "Pulse test only",
					airTightnessTestResult: 10,
				},
			},
		};

		const dwellingFabric: DwellingFabric = {
			dwellingSpaceZoneParameters: {
				...baseForm,
				data: {
					volume: 550,
					livingZoneArea: 80,
					groundFloorArea: 60,
					restOfDwellingArea: 20,
				},
			},
			dwellingSpaceLighting: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "Bulb 1",
						numberOfBulbs: 5,
						power: 5,
						efficacy: 120,
					},
				}],
			},
			dwellingSpaceFloors: {
				dwellingSpaceGroundFloor: {
					...baseForm,
					data: [
						{
							...baseForm,
							data: {
								id: "ad81239d-bb32-458e-aa3a-cb7ec376fbe3",
								name: "ground floor 1",
								surfaceArea: 12,
								totalArea: 20,
								uValue: 5,
								thermalResistance: 2,
								arealHeatCapacity: "Very light",
								massDistributionClass: "E",
								perimeter: 40,
								thicknessOfWalls: unitValue(0.8, metre),
								typeOfGroundFloor: "Slab_edge_insulation" as const,
								edgeInsulationType: ["horizontal"] as ["horizontal"],
								horizontalEdgeInsulationWidth: unitValue(32, centimetre),
								horizontalEdgeInsulationThermalResistance: 2.4,
							},
						},
						{
							...baseForm,
							data: {
								id: "f5021de4-518a-41b4-8f14-0d8a9804cdd9",
								name: "ground floor 2",
								surfaceArea: 26,
								totalArea: 30,
								uValue: 5,
								thermalResistance: 2,
								arealHeatCapacity: "Very light",
								massDistributionClass: "D",
								perimeter: 21,
								typeOfGroundFloor: "Heated_basement",
								thicknessOfWalls: unitValue(40, millimetre),
								depthOfBasementFloorBelowGround: 2,
								thermalResistanceOfBasementWalls: 3,
							},
						},
					],
				},
				dwellingSpaceInternalFloor: {
					...baseForm,
					data: [
						{
							...baseForm,
							data: {
								id: "c70c9862-f536-45b4-9d45-58c5cb612d9c",
								name: "internal floor 1",
								typeOfInternalFloor: "unheatedSpace",
								surfaceAreaOfElement: 6,
								arealHeatCapacity: "Very light",
								massDistributionClass: "IE",
								thermalResistanceOfAdjacentUnheatedSpace: 1,
								uValue: 0.5,
								pitchOption: "180",
								pitch: 180,
							},
						},
						{
							...baseForm,
							data: {
								id: "a95f3cb2-62cc-405f-9eb6-bee5d6b6b747",
								name: "internal floor 2",
								typeOfInternalFloor: "heatedSpace",
								surfaceAreaOfElement: 4,
								arealHeatCapacity: "Medium",
								massDistributionClass: "M",
								uValue: 0.5,
								pitchOption: "180",
								pitch: 180,
							},
						},
					],
				},
				dwellingSpaceExposedFloor: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							name: "exposed floor 1",
							length: 5,
							width: 2,
							elevationalHeight: 1,
							surfaceArea: 10,
							arealHeatCapacity: "Medium",
							massDistributionClass: "D",
							pitch: 180,
							uValue: 0.1,
						},
					}],
				},
				dwellingSpaceFloorAboveUnheatedBasement: {
					...baseForm,
				},
				dwellingSpaceFloorOfHeatedBasement: {
					...baseForm,
					data: [],
				},
				dwellingSpacePartyFloor: {
					...baseForm,
					data: [],
				},
			},
			dwellingSpaceWalls: {
				dwellingSpacePartyWall: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							id: externalWallId,
							name: "party wall 1",
							pitchOption: "90",
							pitch: 90,
							surfaceArea: 15,
							uValueWholeWall: 1,
							thermalResistanceHalfWall: 2.5,
							arealHeatCapacity: "Very light",
							massDistributionClass: "E",
							partyWallCavityType: "solid",
						},
					}],
				},
				dwellingSpaceExternalWall: {
					...baseForm,
					data: [
						{
							...baseForm,
							data: {
								id: externalWallId,
								name: "external wall 1",
								pitchOption: "custom",
								pitch: 45,
								orientation: 30,
								height: 2.6,
								length: 3,
								elevationalHeight: 1,
								surfaceArea: 20,
								uValue: 1,
								colour: "Light",
								arealHeatCapacity: "Light",
								massDistributionClass: "D",
							},
						},
					],
				},
				dwellingSpaceInternalWall: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							id: internalWallId,
							name: "internal wall 1",
							pitchOption: "90",
							pitch: 90,
							surfaceAreaOfElement: 15,
							arealHeatCapacity: "Very light",
							massDistributionClass: "I",
							uValue: 1,
						},
					}],
				},
				dwellingSpaceWallToUnheatedSpace: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							id: "17a405ad-3fc8-41a2-b4b2-6206db6085a9",
							name: "wall to garage",
							pitchOption: "custom",
							pitch: 90,
							surfaceAreaOfElement: 20,
							uValue: 1,
							arealHeatCapacity: "Very light",
							massDistributionClass: "D",
							thermalResistanceOfAdjacentUnheatedSpace: 2.5,
						},
					}],
				},
				dwellingSpaceWallOfHeatedBasement: {
					...baseForm,
				},
			},
			dwellingSpaceRoofs: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "85343964-1c5f-416b-b4af-0d16c06d3046",
						name: "roof 1",
						typeOfRoof: "flatAboveHeatedSpace",
						pitch: 20,
						orientation: 180,
						length: 2.5,
						width: 10,
						elevationalHeightOfElement: 0,
						surfaceArea: 25,
						uValue: 0.1,
						colour: "Dark",
						arealHeatCapacity: "Very light",
						massDistributionClass: "I",
					},
				}],
			},
			dwellingSpaceDoors: {
				dwellingSpaceExternalUnglazedDoor: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							name: "front door",
							associatedItemId: externalWallId,
							isTheFrontDoor: false,
							height: 2.6,
							width: 1.2,
							elevationalHeight: 1,
							arealHeatCapacity: "Light",
							massDistributionClass: "I",
							colour: "Intermediate",
							uValue: 10,
						},
					}],
				},
				dwellingSpaceExternalGlazedDoor: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							id: "external-glazed-door-id",	
							name: "external glazed door",
							height: 3,
							width: 1,
							isTheFrontDoor: false,
							associatedItemId: externalWallId,
							solarTransmittance: 0.5,
							elevationalHeight: 0.2,
							openingToFrameRatio: 0.7,
							openableParts: [
								{
									maximumOpenableArea: 3,
									freeAreaHeight: 2,
									midHeight: 3,
								},
							],
							securityRisk: false,
							uValue: 10,
							numberOpenableParts: "1",
							curtainsOrBlinds: false,
							hasShading: true,
							depthOfReveal: 200,
							distanceFromGlassToStartOfReveal: 100,
							shading: [
								{
									name: "blep",
									typeOfShading: "overhang",
									depth: 10,
									distance: 9,
								},
								{
									name: "bleep",
									typeOfShading: "left_side_fin",
									depth: 8,
									distance: 7,
								},
								{
									name: "bloop",
									typeOfShading: "right_side_fin",
									depth: 6,
									distance: 5,
								},
								// {
								// 	name: "blomp",
								// 	typeOfShading: "frame_or_reveal",
								// 	depth: 4,
								// 	distance: 3,
								// },
								{
									name: "blomk",
									typeOfShading: "obstacle",
									transparency: 20,
									distance: 2,
									height: 1,
								},
							] satisfies ShadingObjectData[],
						},
					}],
				},
				dwellingSpaceInternalDoor: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							typeOfInternalDoor: "heatedSpace",
							name: "bathroom door",
							isTheFrontDoor: false,
							surfaceArea: 1.4,
							arealHeatCapacity: "Light",
							massDistributionClass: "IE",
							associatedItemId: internalWallId,
							uValue: 1,
						},
					},
					{
						...baseForm,
						data: {
							typeOfInternalDoor: "unheatedSpace",
							name: "door to garage",
							isTheFrontDoor: false,
							surfaceArea: 1.4,
							arealHeatCapacity: "Very light",
							massDistributionClass: "IE",
							associatedItemId: internalWallId,
							uValue: 1,
							thermalResistanceOfAdjacentUnheatedSpace: 2.5,
						},
					}],
				},
			},
			dwellingSpaceWindows: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "0b77e247-53c5-42b8-9dbd-83cbfc8cffff",
						name: "bedroom window",
						associatedItemId: externalWallId,
						height: 2,
						width: 2,
						uValue: 0.1,
						securityRisk: true,
						solarTransmittance: 0.2,
						elevationalHeight: 1,
						numberOpenableParts: "1",
						openableParts: [
							{
								maximumOpenableArea: 1,
								freeAreaHeight: 1,
								midHeight: 1,
							},
						],
						curtainsOrBlinds: true,
						treatmentType: "curtains",
						treatmentControls: "manual",
						thermalResistivityIncrease: 1,
						solarTransmittanceReduction: 0.1,
						openingToFrameRatio: 0.8,
						depthOfReveal: 200,
						distanceFromGlassToStartOfReveal: 100,
						hasShading: true,
						shading: [
							{
								name: "blep",
								typeOfShading: "overhang",
								depth: 10,
								distance: 9,
							},
							{
								name: "bleep",
								typeOfShading: "left_side_fin",
								depth: 8,
								distance: 7,
							},
							{
								name: "bloop",
								typeOfShading: "right_side_fin",
								depth: 6,
								distance: 5,
							},
							// {
							// 	name: "blomp",
							// 	typeOfShading: "frame_or_reveal",
							// 	depth: 4,
							// 	distance: 3,
							// },
							{
								name: "blomk",
								typeOfShading: "obstacle",
								transparency: 20,
								distance: 2,
								height: 1,
							},
						] satisfies ShadingObjectData[],
					} as const,
				}],
			},
			dwellingSpaceThermalBridging: {
				dwellingSpaceLinearThermalBridges: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							name: "linear thermal bridge",
							typeOfThermalBridge: "E3",
							linearThermalTransmittance: 0.03,
							length: 1.2,
						},
					}],
				},
				dwellingSpacePointThermalBridges: {
					...baseForm,
					data: [{
						...baseForm,
						data: {
							name: "point thermal bridge 1",
							heatTransferCoefficient: 0.045,
						},
					},
					{
						...baseForm,
						data: {
							name: "point thermal bridge 2",
							heatTransferCoefficient: 0.035,
						},
					},
					{
						...baseForm,
						data: {
							name: "point thermal bridge 3",
							heatTransferCoefficient: 0.067,
						},
					}],
				},
			},
		};

		const spaceHeating: SpaceHeating = {
			heatNetworks: {
				...baseForm,
			},
			heatSource: {
				...baseForm,
				complete: true,
				data: [{
					data: {
						id: "HP-1",
						name: "Heat pump 1",
						typeOfHeatSource: "heatPump",
						typeOfHeatPump: "airSource",
						productReference: "HP-456",
						maxFlowTemp: { amount: 18, unit: "celsius" },
						hasBufferTank: true,
						bufferTankDailyEnergyLoss: unitValue(1.5, "kilowatt-hour"),
						bufferTankVolume: unitValue(150, "litres"),
						bufferTankPumpFlowRate: unitValue(15, "litres per minute"),
						bufferTankPumpPower: unitValue(0.3, "kilowatt"),
					},
					complete: true,
				}],
			},
			heatEmitters: {
				...baseForm,
				data: [{
					data: {
						id: "ufh1",
						name: "UFH System",
						typeOfHeatEmitter: "wetDistributionSystem",
						emitters: [{
							id: "ufh-emitter-1",
							name: "Underfloor heating 1",
							typeOfHeatEmitter: "underFloorHeating",
							productReference: "UFH-123",
							areaOfUnderFloorHeating: 50,
						}],
						heatSource: "HP-1",
						ecoDesignControllerClass: "1",
						designFlowTemp: 40,
						designTempDiffAcrossEmitters: 5,
						hasVariableFlowRate: false,
						designFlowRate: 200,
						percentageRecirculated: 20,
						heatingRank: 2,
					},
					complete: true,
				},
				{
					data: {
						id: "wah1",
						name: "Warm Air Heater 1",
						typeOfHeatEmitter: "warmAirHeater",
						convectionFraction: 0.8,
						numOfWarmAirHeaters: 2,
						designTempDiffAcrossEmitters: 15,
						heatSource: "HP-1",
						heatingRank: 1,
					},
					complete: true,
				},
				],

			},
			heatingControls: {
				...baseForm,
				data: [{
					data: {
						name: "Heating Controls 1",
						heatingControlType: "separateTemperatureControl",
					}, complete: true,
				}],
				complete: true,
			},
		};

		const cooling: Cooling = {
			airConditioning: {
				...baseForm,
				data: [
					{
						...baseForm,
						data: {
							name: "some-air-conditioning-unit-name-1",
							convectionFraction: 0.2,
							coolingCapacity: 60,
							seasonalEnergyEfficiencyRatio: 4,
						},
					},
					{
						...baseForm,
						data: {
							
							name: "some-air-conditioning-unit-name-2",
							convectionFraction: 0.2,
							coolingCapacity: 60,
							seasonalEnergyEfficiencyRatio: 4,
						},
					},
				],
			},
		};

		const domesticHotWater: DomesticHotWater = {
			heatSources: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "dhwHP-1",
						isExistingHeatSource: true,
						heatSourceId: "HP-1",
						coldWaterSource: "mainsWater",
						maxFlowTemp: { amount: 10, unit: "celsius" },
					},
				}],
			},
			wwhrs: {
				...baseForm,
			},
			preheatedWaterStorage: {
				...baseForm,
			},
			waterStorage: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						id: "hw cylinder 1 id",
						name: "hw cylinder 1 name",
						storageCylinderVolume: {
							amount: 80,
							unit: "litres" as const,
						},
						dailyEnergyLoss: 10,
						typeOfWaterStorage: "hotWaterCylinder",
						areaOfHeatExchanger: 2.5,
						heaterPosition: 0.1,
						thermostatPosition: 0.33,
						coldWaterSource: "mainsWater",
					},
				}],
			},
			hotWaterOutlets: {
				...baseForm,
				data: [
					{
						...baseForm,
						data: {
							id: "mixer shower 1 id",
							name: "mixer shower 1 name",
							flowRate: 14,
							typeOfHotWaterOutlet: "mixedShower",
							coldWaterSource: "mainsWater",
							wwhrs: false as const,
							isAirPressureShower: false as const,
						},
					},
					{
						...baseForm,
						data: {
							id: "mixer shower 2 id",
							name: "mixer shower 2 name",
							flowRate: 12,
							typeOfHotWaterOutlet: "mixedShower",
							coldWaterSource: "mainsWater",
							wwhrs: false as const,
							isAirPressureShower: false as const,
						},
					},
					{
						...baseForm,
						data: {
							id: "electric shower 1 id",
							name: "electric shower 1 name",
							ratedPower: 20,
							typeOfHotWaterOutlet: "electricShower",
							coldWaterSource: "mainsWater",
						},
					},
					{
						...baseForm,
						data: {
							name: "small bath name",
							id: "small bath id",
							size: 80,
							typeOfHotWaterOutlet: "bath",
							coldWaterSource: "mainsWater",
						},
					},
					{
						...baseForm,
						data: {
							name: "medium bath name",
							id: "medium bath id",
							size: 180,
							typeOfHotWaterOutlet: "bath",
							coldWaterSource: "mainsWater",
						},
					},
					{
						...baseForm,
						data: {
							name: "large bath name",
							id: "large bath id",
							size: 400,
							typeOfHotWaterOutlet: "bath",
							coldWaterSource: "mainsWater",
						},
					},
					{
						...baseForm,
						data: {
							id: "kitchen sink id",
							name: "kitchen sink name",
							flowRate: 7.4,
							typeOfHotWaterOutlet: "otherHotWaterOutlet",
							coldWaterSource: "mainsWater",
						},
					},
					{
						...baseForm,
						data: {
							id: "bathroom basin id",
							name: "bathroom basin name",
							flowRate: 6.4,
							typeOfHotWaterOutlet: "otherHotWaterOutlet",
							coldWaterSource: "mainsWater",
						},
					},
					{
						...baseForm,
						data: {
							id: "cloakroom basin id",
							name: "cloakroom basin name",
							flowRate: 6.4,
							typeOfHotWaterOutlet: "otherHotWaterOutlet",
							coldWaterSource: "mainsWater",
						},
					},
				],
			},
			pipework: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "pipework 1",
						internalDiameter: 15,
						externalDiameter: 22,
						length: 5,
						insulationThickness: 13,
						thermalConductivity: 0.035,
						surfaceReflectivity: true,
						pipeContents: "water",
						waterStorage: "hw cylinder 1 id",
						location: "heatedSpace",
					},
				},
				{
					...baseForm,
					data: {
						name: "external pipework",
						internalDiameter: 28,
						externalDiameter: 28,
						length: 32,
						insulationThickness: 13,
						thermalConductivity: 0.040,
						surfaceReflectivity: false,
						pipeContents: "glycol25",
						waterStorage: "hw cylinder 1 id",
						location: "unheatedSpace",
					},
				}],
			},
		};

		const pvAndBatteries: PvAndBatteries = {
			pvs: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "pv system 1",
						peakPower: 2,
						ventilationStrategy: "moderately_ventilated",
						pitch: 15,
						orientation: 90,
						elevationalHeight: 1,
						lengthOfPV: 0.4,
						widthOfPV: 0.5,
						inverterPeakPowerAC: 3,
						inverterPeakPowerDC: 3.8,
						locationOfInverter: "heated_space",
						inverterType: "optimised_inverter",
						hasShading: true,
						shading: [{
							name: "Chimney",
							typeOfShading: "obstacle" as const,
							height: 5,
							distance: 2,
							transparency: 0,
						}],
					},
				}],
			},
			electricBattery: {
				...baseForm,
				data: [{
					...baseForm,
					data: {
						name: "electric battery 1",
						capacity: 12,
						chargeEfficiency: 1,
						location: "inside",
						maximumChargeRate: 90,
						minimumChargeRate: 80,
						maximumDischargeRate: 20,
					},
				}],
			},
			diverters: {
				...baseForm,
				data: [{
					data: {
						name: "diverter 1",
						electricityPriority: "diverter",
					},
					complete: true,
				}],
			},
		};

		store.$state = {
			dwellingDetails,
			domesticHotWater,
			dwellingFabric,
			infiltrationAndVentilation,
			spaceHeating,
			pvAndBatteries,
			cooling,
		};

		const expectedResult: FhsInputSchema = expectedFlatInput;

		// Act
		const fhsInputData = mapFhsInputData(resolveState(store.$state));

		// Assert
		expect(fhsInputData).toBeDefined();
		expect(fhsInputData).toEqual(expectedResult);
	});

	test("the expected results pass against the current FHS input schema", () => {
		const expectedsToTest = [
			expectedHouseInput,
			expectedFlatInput,
		];

		const validate = ajv.getSchema("fhs")!;

		for (const input of expectedsToTest) {
			expect(validate(input)).toPassJsonSchema(validate);
		}
	});
});