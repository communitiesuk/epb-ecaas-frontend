import type { SchemaMixerShower } from "~/schema/api-schema.types";
import type { BathData, DomesticHotWaterHeatSourceData, EcaasForm, HeatSourceData, PreheatedWaterStorageData, WaterStorageData, WwhrsData } from "~/stores/ecaasStore.schema";
import { kilowatt } from "~/utils/units/power";
import { celsius } from "~/utils/units/temperature";
import { defaultElectricityEnergySupplyName } from "./common";
import { defaultColdWaterSourceData, mapColdWaterSource, mapDomesticHotWaterData, mapHotWaterSourcesData, mapPreheatedWaterSourceData } from "./domesticHotWaterMapper";
import type { FhsInputSchema } from "./fhsInputMapper";

const baseForm = {
	data: [],
	complete: true as const,
};

describe("domestic hot water mapper", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	const coldWaterSourceMainsWater: Pick<FhsInputSchema, "ColdWaterSource"> = {
		ColdWaterSource: {
			["mains water"]: defaultColdWaterSourceData,
		},
	};

	const coldWaterSourceHeaderTank: Pick<FhsInputSchema, "ColdWaterSource"> = {
		ColdWaterSource: {
			["header tank"]: defaultColdWaterSourceData,
		},
	};

	const heatSourceId = "efa1b2c3-d4e5-6789-0123-456789abcdef";
	const heatSourceIdInSH = "efa1b2c3-d4e5-6789-0123-456789abcd12";

	const heatNetwork = {
		data: {
			id: "heat-network-123",
			name: "Heat Network",
			productReference: "42",
			typeOfHeatNetwork: "communalHeatNetwork",
			subHeatNetworkName: "Sub Heat Network",
		},
		complete: true,
	} as const satisfies EcaasForm<HeatNetworkData>;
	// water storage

	// water storage
	const storageTank = {
		data: {
			typeOfWaterStorage: "hotWaterCylinder",
			name: "Hot Water Cylinder",
			id: "efa1b2c3-d4e5-6789-0123-456789abcd11",
			storageCylinderVolume: { amount: 30, unit: "litres" },
			dailyEnergyLoss: 40,
			heaterPosition: 0.2,
			thermostatPosition: 0.8,
			coldWaterSource: "mainsWater",
		},
		complete: true,
	} as const satisfies EcaasForm<WaterStorageData>;

	const storageTankWithHeaderTank: EcaasForm<WaterStorageData> = {
		data: {
			...storageTank.data,
			coldWaterSource: "headerTank",
		},
		complete: true,
	};

	const storageTankWithHeatEx = {
		data: {
			...storageTank.data,
			areaOfHeatExchanger: 42,
		},
		complete: true,
	} as const satisfies EcaasForm<WaterStorageData>;

	const smartHotWaterTank = {
		data: {
			typeOfWaterStorage: "smartHotWaterTank",
			name: "Smart Hot Water Tank",
			id: "efa1b2c3-d4e5-6789-0123-456789abcd12",
			heaterPosition: 0.2,
			productReference: "BLOOP-DOOP-123",
			coldWaterSource: "mainsWater",
		},
		complete: true,
	} as const satisfies EcaasForm<WaterStorageData>;

	// heat sources inputted in DHW

	const heatPump = {
		data: {
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			name: "DHW heatPump",
			typeOfHeatSource: "heatPump",
			isExistingHeatSource: false,
			productReference: "HP-12345",
			typeOfHeatPump: "airSource",
			maxFlowTemp: unitValue(17, celsius),
			energySupply: "electricity",
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const heatPumpHWOnly = {
		data: {
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			name: "DHW HW Only Heat Pump",
			typeOfHeatSource: "heatPump",
			isExistingHeatSource: false,
			productReference: "HP-12346",
			typeOfHeatPump: "hotWaterOnly",
			energySupply: "mains_gas",
			maxFlowTemp: unitValue(17, celsius),
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const heatInterfaceUnit = {
		data: {
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			name: "DHW HIU HW Only",
			typeOfHeatSource: "heatInterfaceUnit",
			coldWaterSource: "headerTank",
			isExistingHeatSource: false,
			productReference: "HIU-12346",
			associatedHeatNetworkId: heatNetwork.data.id,
			buildingLevelLosses: unitValue(0.5, kilowatt),
			maxFlowTemp: unitValue(17, celsius),
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const heatBattery = {
		data: {
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			name: "DHW heatBattery",
			typeOfHeatSource: "heatBattery",
			coldWaterSource: "mainsWater",
			isExistingHeatSource: false,
			productReference: "HB-12345",
			typeOfHeatBattery: "heatBatteryDryCore",
			numberOfUnits: 1,
			maxFlowTemp: unitValue(32, celsius),
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const combiBoiler = {
		data: {
			typeOfHeatSource: "boiler",
			typeOfBoiler: "combiBoiler",
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			isExistingHeatSource: false,
			name: "DHW boiler",
			coldWaterSource: "mainsWater",
			productReference: "BOIL-12345",
			maxFlowTemp: unitValue(32, celsius),
			needsSpecifiedLocation: false,
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const regularBoiler = {
		data: {
			typeOfHeatSource: "boiler",
			typeOfBoiler: "regularBoiler",
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			isExistingHeatSource: false,
			name: "DHW boiler",
			coldWaterSource: "mainsWater",
			productReference: "BOIL-12345",
			maxFlowTemp: unitValue(32, celsius),
			needsSpecifiedLocation: false,
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const immersionHeater = {
		data: {
			typeOfHeatSource: "immersionHeater",
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			isExistingHeatSource: false,
			name: "DHW immersion",
			power: 49,
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const solarThermal = {
		data: {
			typeOfHeatSource: "solarThermalSystem",
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			isExistingHeatSource: false,
			name: "DHW immersion",
			locationOfCollectorLoopPiping: "heatedSpace",
			collectorModuleArea: 24,
			numberOfCollectorModules: 3,
			peakCollectorEfficiency: 0.99,
			incidenceAngleModifier: 42,
			firstOrderHeatLossCoefficient: 0.2,
			secondOrderHeatLossCoefficient: 0.33,
			heatLossCoefficientOfSolarLoopPipe: 0.6,
			collectorMassFlowRate: 29,
			powerOfCollectorPump: { amount: 39, unit: "kilowatt" },
			powerOfCollectorPumpController: { amount: 2, unit: "kilowatt" },
			pitch: 19,
			orientation: 11,
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const pointOfUse = {
		data: {
			typeOfHeatSource: "pointOfUse",
			id: heatSourceId,
			heatSourceId: "NEW_HEAT_SOURCE",
			isExistingHeatSource: false,
			name: "DHW POU",
			coldWaterSource: "mainsWater",
		},
		complete: true,
	} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

	const wwhrs = {
		...baseForm,
		data: {
			id: "7947d8c7-5379-4d38-9138-27bf86da3001",
			name: "WWHRS",
			coldWaterSource: "mainsWater",
			productReference: "1000",
		},
	} as const satisfies EcaasForm<WwhrsData>;

	const preheatedTank = {
		data: {
			typeOfWaterStorage: "hotWaterCylinder",
			name: "Pre-heated Water Cylinder",
			id: "98e86654-da4f-4b16-a883-374a5175b4b9",
			storageCylinderVolume: { amount: 30, unit: "litres" },
			dailyEnergyLoss: 40,
			heaterPosition: 0.2,
			areaOfHeatExchanger: unitValue(1, "metres square"),
			thermostatPosition: 0.8,
			coldWaterSource: wwhrs.data.id,
			heatSourceId: heatPump.data.id,
		},
		complete: true,
	} as const satisfies EcaasForm<PreheatedWaterStorageData>;

	const preheatedTankWithMainsWater = {
		data: {
			...preheatedTank.data,
			coldWaterSource: "mainsWater",
		},
		complete: true,
	} as const satisfies EcaasForm<PreheatedWaterStorageData>;

	const preheatedTankWithHeaderTank = {
		data: {
			...preheatedTank.data,
			coldWaterSource: "headerTank",
		},
		complete: true,
	} as const satisfies EcaasForm<PreheatedWaterStorageData>;

	const pipework = {
		data: {
			name: "Pipework Kitchen Sink",
			waterStorage: storageTank.data.id,
			internalDiameter: 10,
			externalDiameter: 10,
			length: 3,
			insulationThickness: 5,
			thermalConductivity: 1,
			surfaceReflectivity: true,
			pipeContents: "water",
			location: "heatedSpace",
		},
		complete: true,
	} as const satisfies EcaasForm<PipeworkData>;

	describe("water storage and heat sources", () => {
		/**
		These are the permutations that we need to consider, in the format:
		[heat source, water storage]
	
		a * indicates that permutation is being explicitly tested
	
		if no * is present, each component of that permutation should be 
		included in some other test
	
		null water storage cases should always be tested because they get 
		mapped differently
		 
		--- heat source defined in DHW ---
	
	*	[heatPump, storageTank],
		[heatPump, smartHotWaterTank],
		
		[immersionHeater, storageTank],
	*	[immersionHeater, smartHotWaterTank],
		
	*	[solarThermal, storageTank],
		[solarThermal, smartHotWaterTank],
		
		[heatBattery, storageTank],
	*	[heatBattery, smartHotWaterTank],
	*	[heatBattery, null],
		
	*	[boiler, storageTank],
		[boiler, smartHotWaterTank],
	*	[boiler, null],
		
		// TODO HIUs
		[heatInterfaceUnit, storageTank],
	*	[heatInterfaceUnit, smartHotWaterTank],
	*	[heatInterfaceUnit, null],
	
	*	[pointOfUse, null],
	
		--- heat source defined in SH ---
		
		[heatPumpInSH, storageTank],
	*	[heatPumpInSH, smartHotWaterTank],
		
	*	[heatBatteryInSH, storageTank],
		[heatBatteryInSH, smartHotWaterTank],
	*	[heatBatteryInSH, null],
		
		[boilerInSH, storageTank],
	*	[boilerInSH, smartHotWaterTank],
	*	[boilerInSH, null],
		
		// TODO HIUs
	*	[heatInterfaceUnitInSH, storageTank],
		[heatInterfaceUnitInSH, smartHotWaterTank],
	*	[heatInterfaceUnitInSH, null],
		 */

		describe("heat source defined in DHW", () => {
			it.each(
				[
					{
						heatSource: heatPump, waterStorage: storageTank, pipework,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "StorageTank",
									ColdWaterSource: "mains water",
									volume: storageTank.data.storageCylinderVolume.amount,
									daily_losses: storageTank.data.dailyEnergyLoss,
									HeatSource: {
										[heatPump.data.name]: {
											type: "HeatSourceWet",
											name: heatPump.data.name,
											heater_position: storageTank.data.heaterPosition,
											thermostat_position: storageTank.data.thermostatPosition,
											temp_flow_limit_upper: heatPump.data.maxFlowTemp.amount,
										},
									},
									primary_pipework: [
										{
											location: "internal",
											internal_diameter_mm: 10,
											external_diameter_mm: 10,
											pipe_contents: "water",
											length: 3,
											insulation_thickness_mm: 5,
											insulation_thermal_conductivity: 1,
											surface_reflectivity: true,
										},
									],
								},
							},
							HeatSourceWet: {
								[heatPump.data.name]: {
									type: "HeatPump",
									is_heat_network: false,
									product_reference: heatPump.data.productReference,
									EnergySupply: "mains elec",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: heatPumpHWOnly, waterStorage: storageTankWithHeatEx,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "StorageTank",
									ColdWaterSource: "mains water",
									volume: storageTankWithHeatEx.data.storageCylinderVolume.amount,
									daily_losses: storageTankWithHeatEx.data.dailyEnergyLoss,
									heat_exchanger_surface_area: storageTankWithHeatEx.data.areaOfHeatExchanger,
									HeatSource: {
										[heatPumpHWOnly.data.name]: {
											type: "HeatPump_HWOnly",
											heater_position: storageTankWithHeatEx.data.heaterPosition,
											thermostat_position: storageTankWithHeatEx.data.thermostatPosition,
											product_reference: heatPumpHWOnly.data.productReference,
										},
									},
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: immersionHeater, waterStorage: smartHotWaterTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "SmartHotWaterTank",
									EnergySupply_pump: "mains elec",
									product_reference: smartHotWaterTank.data.productReference,
									HeatSource: {
										[immersionHeater.data.name]: {
											type: "ImmersionHeater",
											power: immersionHeater.data.power,
											EnergySupply: "mains elec",
											heater_position: smartHotWaterTank.data.heaterPosition,
										},
									},
									ColdWaterSource: "mains water",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: solarThermal, waterStorage: storageTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "StorageTank",
									ColdWaterSource: "mains water",
									volume: storageTank.data.storageCylinderVolume.amount,
									daily_losses: storageTank.data.dailyEnergyLoss,
									HeatSource: {
										[solarThermal.data.name]: {
											type: "SolarThermalSystem",
											heater_position: storageTank.data.heaterPosition,
											thermostat_position: storageTank.data.thermostatPosition,
											sol_loc: "HS",
											area_module: solarThermal.data.collectorModuleArea,
											modules: solarThermal.data.numberOfCollectorModules,
											peak_collector_efficiency: solarThermal.data.peakCollectorEfficiency,
											incidence_angle_modifier: solarThermal.data.incidenceAngleModifier,
											first_order_hlc: solarThermal.data.firstOrderHeatLossCoefficient,
											second_order_hlc: solarThermal.data.secondOrderHeatLossCoefficient,
											collector_mass_flow_rate: solarThermal.data.collectorMassFlowRate,
											power_pump: solarThermal.data.powerOfCollectorPump.amount,
											power_pump_control: solarThermal.data.powerOfCollectorPumpController.amount,
											EnergySupply: defaultElectricityEnergySupplyName,
											tilt: solarThermal.data.pitch,
											orientation360: solarThermal.data.orientation,
											solar_loop_piping_hlc: solarThermal.data.heatLossCoefficientOfSolarLoopPipe,
										},
									},
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: heatBattery, waterStorage: smartHotWaterTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "SmartHotWaterTank",
									EnergySupply_pump: "mains elec",
									product_reference: smartHotWaterTank.data.productReference,
									HeatSource: {
										[heatBattery.data.name]: {
											type: "HeatSourceWet",
											name: heatBattery.data.name,
											heater_position: storageTank.data.heaterPosition,
											temp_flow_limit_upper: heatBattery.data.maxFlowTemp.amount,
										},
									},
									ColdWaterSource: "mains water",
								},
							},
							HeatSourceWet: {
								[heatBattery.data.name]: {
									type: "HeatBattery",
									is_heat_network: false,
									product_reference: heatBattery.data.productReference,
									EnergySupply: "mains elec",
									battery_type: "dry_core",
									number_of_units: heatBattery.data.numberOfUnits,
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: combiBoiler, waterStorage: storageTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "StorageTank",
									ColdWaterSource: "mains water",
									volume: storageTank.data.storageCylinderVolume.amount,
									daily_losses: storageTank.data.dailyEnergyLoss,
									HeatSource: {
										[combiBoiler.data.name]: {
											type: "HeatSourceWet",
											name: combiBoiler.data.name,
											heater_position: storageTank.data.heaterPosition,
											thermostat_position: storageTank.data.thermostatPosition,
											temp_flow_limit_upper: combiBoiler.data.maxFlowTemp.amount,
										},
									},
								},
							},
							HeatSourceWet: {
								[combiBoiler.data.name]: {
									type: "Boiler",
									is_heat_network: false,
									product_reference: combiBoiler.data.productReference,
									EnergySupply: "mains elec",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: heatInterfaceUnit, waterStorage: smartHotWaterTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "SmartHotWaterTank",
									EnergySupply_pump: "mains elec",
									product_reference: smartHotWaterTank.data.productReference,
									HeatSource: {
										[heatInterfaceUnit.data.name]: {
											type: "HeatSourceWet",
											heater_position: smartHotWaterTank.data.heaterPosition,
											temp_flow_limit_upper: heatInterfaceUnit.data.maxFlowTemp.amount,
											name: heatInterfaceUnit.data.name,
										},
									},
									ColdWaterSource: "mains water",
								},
							},
							HeatSourceWet: {
								[heatInterfaceUnit.data.name]: {
									type: "HIU",
									is_heat_network: true,
									product_reference: heatInterfaceUnit.data.productReference,
									heat_network_reference: heatNetwork.data.productReference,
									EnergySupply: defaultElectricityEnergySupplyName,
									building_level_distribution_losses: heatInterfaceUnit.data.buildingLevelLosses.amount,
									heat_network_type: "communal",
									sub_heat_network_name: heatNetwork.data.subHeatNetworkName,
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: heatInterfaceUnit, waterStorage: storageTankWithHeaderTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "StorageTank",
									ColdWaterSource: "header tank",
									volume: storageTankWithHeatEx.data.storageCylinderVolume.amount,
									daily_losses: storageTankWithHeatEx.data.dailyEnergyLoss,
									HeatSource: {
										[heatInterfaceUnit.data.name]: {
											type: "HeatSourceWet",
											name: heatInterfaceUnit.data.name,
											heater_position: storageTankWithHeatEx.data.heaterPosition,
											temp_flow_limit_upper: heatInterfaceUnit.data.maxFlowTemp.amount,
											thermostat_position: storageTankWithHeatEx.data.thermostatPosition,
										},
									},
								},
							},
							HeatSourceWet: {
								[heatInterfaceUnit.data.name]: {
									type: "HIU",
									is_heat_network: true,
									product_reference: heatInterfaceUnit.data.productReference,
									heat_network_reference: heatNetwork.data.productReference,
									sub_heat_network_name: heatNetwork.data.subHeatNetworkName,
									EnergySupply: defaultElectricityEnergySupplyName,
									building_level_distribution_losses: heatInterfaceUnit.data.buildingLevelLosses.amount,
									heat_network_type: "communal",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: heatInterfaceUnit, waterStorage: smartHotWaterTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "SmartHotWaterTank",
									EnergySupply_pump: "mains elec",
									product_reference: smartHotWaterTank.data.productReference,
									HeatSource: {
										[heatInterfaceUnit.data.name]: {
											type: "HeatSourceWet",
											heater_position: smartHotWaterTank.data.heaterPosition,
											temp_flow_limit_upper: heatInterfaceUnit.data.maxFlowTemp.amount,
											name: heatInterfaceUnit.data.name,
										},
									},
									ColdWaterSource: "mains water",
								},
							},
							HeatSourceWet: {
								[heatInterfaceUnit.data.name]: {
									type: "HIU",
									is_heat_network: true,
									product_reference: heatInterfaceUnit.data.productReference,
									heat_network_reference: heatNetwork.data.productReference,
									sub_heat_network_name: heatNetwork.data.subHeatNetworkName,
									EnergySupply: defaultElectricityEnergySupplyName,
									building_level_distribution_losses: heatInterfaceUnit.data.buildingLevelLosses.amount,
									heat_network_type: "communal",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
				],
			)("maps a $heatSource.data.typeOfHeatSource heat source attached to a $waterStorage.data.typeOfWaterStorage water storage",
				async ({ heatSource, waterStorage, pipework, expected }) => {
					store.$patch({
						dwellingDetails: {
							generalSpecifications: {
								data: {
									typeOfDwelling: "flat",
								},
								complete: true,
							},
						},
						spaceHeating: {
							heatNetworks: {
								data: [heatNetwork],
								complete: true,
							},
						},
						domesticHotWater: {
							heatSources: {
								data: [heatSource],
								complete: true,
							},
							waterStorage: {
								data: [waterStorage],
								complete: true,
							},
							pipework: {
								data: pipework ? [pipework] : [],
								complete: true,
							},
						},
					});

					expect(mapHotWaterSourcesData(resolveState(store.$state))).toEqual(expected);
				},
			);

			it.each([
				{
					heatSource: heatBattery, expected: {
						HotWaterSource: {
							"hw cylinder": {
								type: "HeatBattery",
								HeatSourceWet: heatBattery.data.name,
								ColdWaterSource: "mains water",
							},
						},
						HeatSourceWet: {
							[heatBattery.data.name]: {
								type: "HeatBattery",
								is_heat_network: false,
								product_reference: heatBattery.data.productReference,
								EnergySupply: "mains elec",
								battery_type: "dry_core",
								number_of_units: heatBattery.data.numberOfUnits,
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
				{
					heatSource: combiBoiler, expected: {
						HotWaterSource: {
							"hw cylinder": {
								type: "CombiBoiler",
								HeatSourceWet: combiBoiler.data.name,
								ColdWaterSource: "mains water",
								product_reference: combiBoiler.data.productReference,
							},
						},
						HeatSourceWet: {
							[combiBoiler.data.name]: {
								type: "Boiler",
								is_heat_network: false,
								product_reference: combiBoiler.data.productReference,
								EnergySupply: "mains elec",
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
				{
					heatSource: pointOfUse, expected: {
						HotWaterSource: {
							"hw cylinder": {
								type: "PointOfUse",
								ColdWaterSource: "mains water",
								efficiency: 1,
								EnergySupply: defaultElectricityEnergySupplyName,
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
				{
					heatSource: heatInterfaceUnit, expected: {
						HotWaterSource: {
							"hw cylinder": {
								type: "HIU",
								HeatSourceWet: heatInterfaceUnit.data.name,
								ColdWaterSource: "header tank",
							},
						},
						HeatSourceWet: {
							[heatInterfaceUnit.data.name]: {
								type: "HIU",
								is_heat_network: true,
								product_reference: heatInterfaceUnit.data.productReference,
								heat_network_reference: heatNetwork.data.productReference,
								EnergySupply: defaultElectricityEnergySupplyName,
								building_level_distribution_losses: heatInterfaceUnit.data.buildingLevelLosses.amount,
								heat_network_type: "communal",
								sub_heat_network_name: heatNetwork.data.subHeatNetworkName,
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
			])("maps a $heatSource.data.typeOfHeatSource dhw heat source attached to no water storage",
				async ({ heatSource, expected }) => {
					store.$patch({
						dwellingDetails: {
							generalSpecifications: {
								data: { typeOfDwelling: "flat" },
								complete: true,
							},
						},
						spaceHeating: {
							heatNetworks: {
								data: [heatNetwork],
								complete: true,
							},
						},
						domesticHotWater: {
							heatSources: {
								data: [heatSource],
								complete: true,
							},
							waterStorage: {
								data: [],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					expect(mapHotWaterSourcesData(resolveState(store.$state))).toEqual(expected);
				},
			);

			// TODO: Remove building_level_distribution_losses from the expected result when Alpha 8 makes this field optional.
			it("maps building level losses as 0 for a HIU in a house", async () => {
				store.$patch({
					dwellingDetails: {
						generalSpecifications: {
							data: {
								typeOfDwelling: "house",
							},
							complete: true,
						},
					},
					spaceHeating: {
						heatNetworks: {
							data: [heatNetwork],
							complete: true,
						},
					},
					domesticHotWater: {
						heatSources: {
							data: [heatInterfaceUnit],
							complete: true,
						},
						waterStorage: {
							data: [storageTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				const result = mapHotWaterSourcesData(resolveState(store.$state));

				expect(result).toEqual(
					expect.objectContaining({
						HeatSourceWet: {
							[heatInterfaceUnit.data.name]: expect.objectContaining({
								type: "HIU",
								building_level_distribution_losses: 0,
							}),
						},
					}),
				);
			});

			it.each([
				{
					name: "regular boiler",
					heatSource: regularBoiler,
				},
				{
					name: "heat pump",
					heatSource: heatPump,
				},
				{
					name: "solar thermal system",
					heatSource: solarThermal,
				},
				{
					name: "immersion heater",
					heatSource: immersionHeater,
				},
			])("throws an error when given a $name without any water storage",
				async ({ heatSource }) => {
					store.$patch({
						domesticHotWater: {
							heatSources: {
								data: [heatSource],
								complete: true,
							},
							waterStorage: {
								data: [],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
						.toThrow("Selected hot water heat source requires water storage - no water storage present");
				},
			);

			it("throws an error when given a point of use heat source with water storage",
				async () => {
					store.$patch({
						domesticHotWater: {
							heatSources: {
								data: [pointOfUse],
								complete: true,
							},
							waterStorage: {
								data: [storageTank],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
						.toThrow("Cannot have a point of use heat source heating a hot water cylinder or smart hot water tank");
				},
			);

			it("throws an error when given a hot water only heat pump and a hw cylinder with no heat exchanger area",
				async () => {
					store.$patch({
						domesticHotWater: {
							heatSources: {
								data: [heatPumpHWOnly],
								complete: true,
							},
							waterStorage: {
								data: [storageTank],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
						.toThrow("Area of heat exchanger must be provided when using a hot water only heat pump");
				},
			);
		});

		describe("heat source defined in SH", () => {
			const existingHeatPump = {
				data: {
					id: heatSourceIdInSH,
					name: "Heat pump space",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "airSource",
					productReference: "HEATPUMP-LARGE",
					maxFlowTemp: unitValue(1, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<HeatSourceData>;

			const dhwWithExistingHeatPump = {
				data: {
					id: heatSourceId,
					coldWaterSource: "mainsWater",
					isExistingHeatSource: true,
					heatSourceId: existingHeatPump.data.id,
					maxFlowTemp: unitValue(50, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

			const existingCombiBoiler = {
				data: {
					id: heatSourceIdInSH,
					name: "Boiler space",
					typeOfHeatSource: "boiler",
					typeOfBoiler: "combiBoiler",
					productReference: "174",
					needsSpecifiedLocation: false,
					maxFlowTemp: unitValue(5, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<HeatSourceData>;

			const existingRegularBoiler = {
				data: {
					id: heatSourceIdInSH,
					name: "Regular ol' boiler",
					typeOfHeatSource: "boiler",
					typeOfBoiler: "regularBoiler",
					productReference: "189",
					needsSpecifiedLocation: false,
					maxFlowTemp: unitValue(72, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<HeatSourceData>;

			const dhwWithExistingBoiler = {
				data: {
					id: heatSourceId,
					coldWaterSource: "mainsWater",
					isExistingHeatSource: true,
					heatSourceId: existingCombiBoiler.data.id,
					maxFlowTemp: unitValue(40, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

			const existingBattery = {
				data: {
					id: heatSourceIdInSH,
					name: "Heat battery space",
					typeOfHeatSource: "heatBattery",
					typeOfHeatBattery: "heatBatteryPcm",
					chargingSource: "electricity",
					productReference: "179",
					numberOfUnits: 1,
					maxFlowTemp: unitValue(11, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<HeatSourceData>;

			const dhwWithExistingBattery = {
				data: {
					id: heatSourceId,
					coldWaterSource: "mainsWater",
					isExistingHeatSource: true,
					heatSourceId: existingBattery.data.id,
					maxFlowTemp: unitValue(31, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;
			const heatInterfaceUnitInSH = {
				data: {
					id: "heat-interface-unit-123",
					typeOfHeatSource: "heatInterfaceUnit",
					name: "Heat Interface Unit 123",
					associatedHeatNetworkId: "heat-network-123",
					productReference: "HIU-12345",
					buildingLevelLosses: unitValue(0.5, kilowatt),
					maxFlowTemp: unitValue(17, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<HeatSourceData>;
			const dhwWithExistingHIU = {
				data: {
					id: heatSourceId,
					coldWaterSource: "mainsWater",
					isExistingHeatSource: true,
					heatSourceId: heatInterfaceUnitInSH.data.id,
					maxFlowTemp: unitValue(31, celsius),
				},
				complete: true,
			} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;
			it.each(
				[
					{
						heatSource: existingHeatPump,
						dhwHeatSource: dhwWithExistingHeatPump,
						waterStorage: smartHotWaterTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									EnergySupply_pump: defaultElectricityEnergySupplyName,
									HeatSource: {
										[existingHeatPump.data.name]: {
											heater_position: smartHotWaterTank.data.heaterPosition,
											name: existingHeatPump.data.name,
											type: "HeatSourceWet",
											temp_flow_limit_upper: dhwWithExistingHeatPump.data.maxFlowTemp.amount,
										},
									},
									ColdWaterSource: "mains water",
									product_reference: smartHotWaterTank.data.productReference,
									type: "SmartHotWaterTank",
								},
							},
							HeatSourceWet: {
								[existingHeatPump.data.name]: {
									EnergySupply: defaultElectricityEnergySupplyName,
									is_heat_network: false,
									product_reference: existingHeatPump.data.productReference,
									type: "HeatPump",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: existingBattery,
						dhwHeatSource: dhwWithExistingBattery,
						waterStorage: storageTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									ColdWaterSource: "mains water",
									daily_losses: storageTank.data.dailyEnergyLoss,
									HeatSource: {
										[existingBattery.data.name]: {
											heater_position: storageTank.data.heaterPosition,
											name: existingBattery.data.name,
											type: "HeatSourceWet",
											thermostat_position: storageTank.data.thermostatPosition,
											temp_flow_limit_upper: dhwWithExistingBattery.data.maxFlowTemp.amount,
										},
									},
									type: "StorageTank",
									volume: storageTank.data.storageCylinderVolume.amount,
								},
							},
							HeatSourceWet: {
								[existingBattery.data.name]: {
									EnergySupply: defaultElectricityEnergySupplyName,
									is_heat_network: false,
									product_reference: existingBattery.data.productReference,
									type: "HeatBattery",
									battery_type: "pcm",
									number_of_units: existingBattery.data.numberOfUnits,
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					{
						heatSource: existingCombiBoiler,
						dhwHeatSource: dhwWithExistingBoiler,
						waterStorage: smartHotWaterTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									EnergySupply_pump: defaultElectricityEnergySupplyName,
									HeatSource: {
										[existingCombiBoiler.data.name]: {
											heater_position: smartHotWaterTank.data.heaterPosition,
											name: existingCombiBoiler.data.name,
											type: "HeatSourceWet",
											temp_flow_limit_upper: dhwWithExistingBoiler.data.maxFlowTemp.amount,
										},
									},
									ColdWaterSource: "mains water",
									product_reference: smartHotWaterTank.data.productReference,
									type: "SmartHotWaterTank",
								},
							},
							HeatSourceWet: {
								[existingCombiBoiler.data.name]: {
									EnergySupply: defaultElectricityEnergySupplyName,
									is_heat_network: false,
									product_reference: existingCombiBoiler.data.productReference,
									type: "Boiler",
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
					// HIU in SH
					{
						heatSource: heatInterfaceUnitInSH,
						dhwHeatSource: dhwWithExistingHIU,
						waterStorage: storageTank,
						expected: {
							HotWaterSource: {
								"hw cylinder": {
									type: "StorageTank",
									ColdWaterSource: "mains water",
									volume: storageTank.data.storageCylinderVolume.amount,
									daily_losses: storageTank.data.dailyEnergyLoss,
									HeatSource: {
										[heatInterfaceUnitInSH.data.name]: {
											type: "HeatSourceWet",
											heater_position: storageTank.data.heaterPosition,
											thermostat_position: storageTank.data.thermostatPosition,
											name: heatInterfaceUnitInSH.data.name,
											temp_flow_limit_upper: dhwWithExistingHIU.data.maxFlowTemp.amount,
										},
									},
								},
							},
							HeatSourceWet: {
								[heatInterfaceUnitInSH.data.name]: {
									type: "HIU",
									is_heat_network: true,
									product_reference: heatInterfaceUnitInSH.data.productReference,
									heat_network_reference: heatNetwork.data.productReference,
									EnergySupply: defaultElectricityEnergySupplyName,
									building_level_distribution_losses: heatInterfaceUnitInSH.data.buildingLevelLosses.amount,
									heat_network_type: "communal",
									sub_heat_network_name: heatNetwork.data.subHeatNetworkName,
								},
							},
						} as const satisfies Partial<FhsInputSchema>,
					},
				],
			)("maps a $heatSource.data.typeOfHeatSource dhw heat source attached to a $waterStorage.data.typeOfWaterStorage water storage",
				async ({ heatSource, dhwHeatSource, waterStorage, expected }) => {
					store.$patch({
						dwellingDetails: {
							generalSpecifications: {
								data: {
									typeOfDwelling: "flat",
								},
								complete: true,
							},
						},
						spaceHeating: {
							heatNetworks: {
								data: [heatNetwork],
								complete: true,
							},
							heatSource: {
								data: [heatSource],
								complete: true,
							},
						},
						domesticHotWater: {
							heatSources: {
								data: [dhwHeatSource],
								complete: true,
							},
							waterStorage: {
								data: [waterStorage],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					const result = mapHotWaterSourcesData(resolveState(store.$state));

					expect(result).toEqual(expected);
				},
			);

			it("falls back to the space heating heat pump's max flow temp when an automatically created DHW heat source has none", async () => {
				const dhwCreatedAutomatically = {
					data: {
						id: heatSourceId,
						isExistingHeatSource: true,
						createdAutomatically: true,
						heatSourceId: existingHeatPump.data.id,
					},
					complete: true,
				} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

				store.$patch({
					dwellingDetails: {
						generalSpecifications: {
							data: {
								typeOfDwelling: "flat",
							},
							complete: true,
						},
					},
					spaceHeating: {
						heatNetworks: {
							data: [heatNetwork],
							complete: true,
						},
						heatSource: {
							data: [existingHeatPump],
							complete: true,
						},
					},
					domesticHotWater: {
						heatSources: {
							data: [dhwCreatedAutomatically],
							complete: true,
						},
						waterStorage: {
							data: [smartHotWaterTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				const result = mapHotWaterSourcesData(resolveState(store.$state));

				expect(result).toEqual(expect.objectContaining({
					HotWaterSource: {
						"hw cylinder": expect.objectContaining({
							HeatSource: {
								[existingHeatPump.data.name]: {
									heater_position: smartHotWaterTank.data.heaterPosition,
									name: existingHeatPump.data.name,
									type: "HeatSourceWet",
									temp_flow_limit_upper: existingHeatPump.data.maxFlowTemp.amount,
								},
							},
						}),
					},
				}));
			});

			it("throws an explicit error when there is no DHW heat source", async () => {
				store.$patch({
					spaceHeating: {
						heatNetworks: {
							data: [heatNetwork],
							complete: true,
						},
						heatSource: {
							data: [existingHeatPump],
							complete: true,
						},
					},
					domesticHotWater: {
						heatSources: {
							data: [],
							complete: true,
						},
						waterStorage: {
							data: [storageTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
					.toThrow("Expected exactly 1 domestic hot water heat source, found 0");
			});

			it("throws an explicit error when more than one non-heat-network DHW reference heat source exists", async () => {
				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPump, heatBattery],
							complete: true,
						},
						waterStorage: {
							data: [storageTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
					.toThrow("Expected exactly 1 domestic hot water heat source, found 2");
			});

			it.each([
				{
					heatSource: existingBattery, dhwHeatSource: dhwWithExistingBattery,
					expected: {
						HotWaterSource: {
							"hw cylinder": {
								ColdWaterSource: "mains water",
								HeatSourceWet: existingBattery.data.name,
								type: "HeatBattery",
							},
						},
						HeatSourceWet: {
							[existingBattery.data.name]: {
								EnergySupply: defaultElectricityEnergySupplyName,
								battery_type: "pcm",
								is_heat_network: false,
								number_of_units: existingBattery.data.numberOfUnits,
								product_reference: existingBattery.data.productReference,
								type: "HeatBattery",
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
				{
					heatSource: existingCombiBoiler, dhwHeatSource: dhwWithExistingBoiler,
					expected: {
						HotWaterSource: {
							"hw cylinder": {
								ColdWaterSource: "mains water",
								HeatSourceWet: existingCombiBoiler.data.name,
								type: "CombiBoiler",
								product_reference: existingCombiBoiler.data.productReference,
							},
						},
						HeatSourceWet: {
							[existingCombiBoiler.data.name]: {
								EnergySupply: defaultElectricityEnergySupplyName,
								is_heat_network: false,
								product_reference: existingCombiBoiler.data.productReference,
								type: "Boiler",
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
				{
					heatSource: heatInterfaceUnitInSH, dhwHeatSource: dhwWithExistingHIU,
					expected: {
						HotWaterSource: {
							"hw cylinder": {
								type: "HIU",
								HeatSourceWet: heatInterfaceUnitInSH.data.name,
								ColdWaterSource: "mains water",
							},
						},
						HeatSourceWet: {
							[heatInterfaceUnitInSH.data.name]: {
								type: "HIU",
								is_heat_network: true,
								product_reference: heatInterfaceUnitInSH.data.productReference,
								heat_network_reference: heatNetwork.data.productReference,
								building_level_distribution_losses: heatInterfaceUnitInSH.data.buildingLevelLosses.amount,
								EnergySupply: defaultElectricityEnergySupplyName,
								heat_network_type: "communal",
								sub_heat_network_name: heatNetwork.data.subHeatNetworkName,
							},
						},
					} as const satisfies Partial<FhsInputSchema>,
				},
			])("maps a $heatSource.data.typeOfHeatSource dhw heat source attached to no water storage",
				async ({ heatSource, dhwHeatSource, expected }) => {
					store.$patch({
						dwellingDetails: {
							generalSpecifications: {
								data: {
									typeOfDwelling: "flat",
								},
								complete: true,
							},
						},
						spaceHeating: {
							heatNetworks: {
								data: [heatNetwork],
								complete: true,
							},
							heatSource: {
								data: [heatSource],
								complete: true,
							},
						},
						domesticHotWater: {
							heatSources: {
								data: [dhwHeatSource],
								complete: true,
							},
							waterStorage: {
								data: [],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					const result = mapHotWaterSourcesData(resolveState(store.$state));

					expect(result).toEqual(expected);
				},
			);

			it.each([
				{
					name: "regular boiler",
					heatSource: existingRegularBoiler,
					dhwHeatSource: dhwWithExistingBoiler,
				},
				{
					name: "heat pump",
					heatSource: existingHeatPump,
					dhwHeatSource: dhwWithExistingHeatPump,
				},
			])("throws an error when given a $name without any water storage",
				async ({ heatSource, dhwHeatSource }) => {
					store.$patch({
						spaceHeating: {
							heatSource: {
								data: [heatSource],
								complete: true,
							},
						},
						domesticHotWater: {
							heatSources: {
								data: [dhwHeatSource],
								complete: true,
							},
							waterStorage: {
								data: [],
								complete: true,
							},
							pipework: {
								data: [],
								complete: true,
							},
						},
					});

					expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
						.toThrow("Selected hot water heat source requires water storage - no water storage present");
				},
			);

		});

		it("throws an explicit error when a DHW heat source reference cannot find its Space Heating heat source", async () => {
			store.$patch({
				domesticHotWater: {
					heatSources: {
						data: [{
							data: {
								id: heatSourceId,
								isExistingHeatSource: true,
								heatSourceId: "missing-id",
								coldWaterSource: "mainsWater",
							},
							complete: true,
						}],
						complete: true,
					},
					waterStorage: {
						data: [storageTank],
						complete: true,
					},
				},
			});

			expect(() => mapHotWaterSourcesData(resolveState(store.$state)))
				.toThrow("Expected associated space heating heat source");
		});

		describe("pre-heated water storage", () => {
			it("maps pre-heated water cylinders to PreHeatedWaterStorage", () => {
				const heatPumpWithCylinder = {
					data: heatPumpHWOnly.data,
					complete: true,
				} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPumpWithCylinder],
							complete: true,
						},
						wwhrs: {
							data: [wwhrs],
							complete: true,
						},
						waterStorage: {
							data: [storageTank],
						},
						preheatedWaterStorage: {
							data: [{
								data: {
									...preheatedTank.data,
									heatSourceId: heatPumpWithCylinder.data.id,
								},
								complete: true,
							}],
							complete: true,
						},
						pipework: {
							data: [{
								data: {
									...pipework.data,
									waterStorage: preheatedTank.data.id,
								},
								complete: true,
							}],
							complete: true,
						},
					},
				});

				const result = mapPreheatedWaterSourceData(resolveState(store.$state));

				const expected: Partial<FhsInputSchema> = {
					PreHeatedWaterSource: {
						"preheated tank": {
							type: "StorageTank",
							ColdWaterSource: "mains water",
							volume: 30,
							init_temp: 20,
							daily_losses: 40,
							heat_exchanger_surface_area: preheatedTank.data.areaOfHeatExchanger.amount,
							HeatSource: {
								[heatPumpHWOnly.data.name]: {
									heater_position: preheatedTank.data.heaterPosition,
									thermostat_position: preheatedTank.data.thermostatPosition,
									type: "HeatPump_HWOnly",
									product_reference: heatPumpHWOnly.data.productReference,
								},
							},
							primary_pipework: [
								{
									location: "internal",
									internal_diameter_mm: 10,
									external_diameter_mm: 10,
									pipe_contents: "water",
									length: 3,
									insulation_thickness_mm: 5,
									insulation_thermal_conductivity: 1,
									surface_reflectivity: true,
								},
							],
						},
					},
				};

				expect(result).toEqual(expected);
			});

			it("maps pre-heated smart hot water tanks", () => {
				const preheatedSmartTank: EcaasForm<Extract<PreheatedWaterStorageData, { typeOfWaterStorage: "smartHotWaterTank" }>> = {
					data: {
						name: "Pre-heated Smart Hot Water Tank",
						id: "a1ccebb7-0c1a-4f52-a1ae-1ea9c10f6132",
						typeOfWaterStorage: "smartHotWaterTank",
						productReference: "SHWT-123",
						heaterPosition: 0.8,
						coldWaterSource: "mainsWater",
						heatSourceId: heatPumpHWOnly.data.id,
					},
					complete: true,
				};

				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPumpHWOnly],
							complete: true,
						},
						preheatedWaterStorage: {
							data: [preheatedSmartTank],
							complete: true,
						},
						pipework: {
							data: [{
								data: {
									...pipework.data,
									waterStorage: preheatedSmartTank.data.id,
								},
								complete: true,
							}],
							complete: true,
						},
					},
				});

				const result = mapPreheatedWaterSourceData(resolveState(store.$state));

				expect(result?.PreHeatedWaterSource?.["preheated tank"]).toEqual({
					type: "SmartHotWaterTank",
					ColdWaterSource: "mains water",
					product_reference: "SHWT-123",
					EnergySupply_pump: defaultElectricityEnergySupplyName,
					init_temp: 20,
					HeatSource: {
						[heatPumpHWOnly.data.name]: {
							heater_position: 0.8,
							type: "HeatPump_HWOnly",
							product_reference: heatPumpHWOnly.data.productReference,
						},
					},
					primary_pipework: [
						{
							location: "internal",
							internal_diameter_mm: 10,
							external_diameter_mm: 10,
							pipe_contents: "water",
							length: 3,
							insulation_thickness_mm: 5,
							insulation_thermal_conductivity: 1,
							surface_reflectivity: true,
						},
					],
				});
			});

			it("maps pre-heated water cylinder cold water source to hot water cylinder", () => {
				const boilerWithCylinder = {
					data: {
						...combiBoiler.data,
						id: "97316c1f-4ffd-4330-adff-7f826ddf3b7a",
						coldWaterSource: storageTank.data.id,
						packagedProductReference: heatPumpHWOnly.data.id,
						energySupply: "mains_gas",
					},
					complete: true,
				} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

				const heatPumpWithCylinder = {
					data: {
						...heatPumpHWOnly.data,
						packageProductIds: [boilerWithCylinder.data.id],
					},
					complete: true,
				} as const satisfies EcaasForm<DomesticHotWaterHeatSourceData>;

				const hotWaterCylinder: EcaasForm<WaterStorageData> = {
					data: {
						...storageTank.data,
						areaOfHeatExchanger: 10,
						coldWaterSource: preheatedTank.data.id,
					},
					complete: true,
				};

				const preheatedCylinder: EcaasForm<PreheatedWaterStorageData> = {
					data: {
						...preheatedTank.data,
						heatSourceId: heatPumpWithCylinder.data.id,
						coldWaterSource: "mainsWater",
					},
					complete: true,
				};

				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPumpWithCylinder, boilerWithCylinder],
							complete: true,
						},
						preheatedWaterStorage: {
							data: [preheatedCylinder],
							complete: true,
						},
						waterStorage: {
							data: [hotWaterCylinder],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				const result = mapHotWaterSourcesData(resolveState(store.$state));

				const expected: Partial<FhsInputSchema> = {
					HotWaterSource: {
						"hw cylinder": {
							type: "StorageTank",
							ColdWaterSource: "mains water",
							volume: 30,
							daily_losses: 40,
							heat_exchanger_surface_area: 10,
							HeatSource: {
								[heatPumpWithCylinder.data.name]: {
									heater_position: hotWaterCylinder.data.heaterPosition,
									type: "HeatPump_HWOnly",
									thermostat_position: storageTank.data.thermostatPosition,
									product_reference: heatPumpHWOnly.data.productReference,
								},
							},
						},
					},
				};

				expect(result).toEqual(expected);
			});

			it("throws an error when no heat source is connected to pre-heated water cylinder", () => {
				store.$patch({
					domesticHotWater: {
						preheatedWaterStorage: {
							data: [preheatedTank],
							complete: true,
						},
					},
				});

				expect(() => mapPreheatedWaterSourceData(resolveState(store.$state)))
					.toThrow("No heat source connected to pre-heated water cylinder");
			});
		});

		describe("cold water source", () => {
			it("maps cold water source from hot water cylinder data", () => {
				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPump],
							complete: true,
						},
						waterStorage: {
							data: [storageTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				const data: Partial<FhsInputSchema> = mapHotWaterSourcesData(resolveState(store.$state))!;

				const result = mapColdWaterSource(data);

				const expected: Pick<FhsInputSchema, "ColdWaterSource"> = {
					ColdWaterSource: coldWaterSourceMainsWater.ColdWaterSource,
				};

				expect(result).toEqual(expected);
			});

			it("maps cold water source from pre-heated water cylinder data", () => {
				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPump],
							complete: true,
						},
						preheatedWaterStorage: {
							data: [preheatedTankWithHeaderTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				const data: Partial<FhsInputSchema> = mapPreheatedWaterSourceData(resolveState(store.$state))!;

				const result = mapColdWaterSource(data);

				const expected: Pick<FhsInputSchema, "ColdWaterSource"> = {
					ColdWaterSource: coldWaterSourceHeaderTank.ColdWaterSource,
				};

				expect(result).toEqual(expected);
			});

			it("sets cold water source to 'mains water' when cold water source for hot water cylinder and pre-heated water cylinder are different", () => {
				store.$patch({
					domesticHotWater: {
						heatSources: {
							data: [heatPump],
							complete: true,
						},
						preheatedWaterStorage: {
							data: [preheatedTankWithMainsWater],
							complete: true,
						},
						waterStorage: {
							data: [storageTankWithHeaderTank],
							complete: true,
						},
						pipework: {
							data: [],
							complete: true,
						},
					},
				});

				const data: Partial<FhsInputSchema> = {
					...mapHotWaterSourcesData(resolveState(store.$state)),
					...mapPreheatedWaterSourceData(resolveState(store.$state)),
				};

				const result = mapColdWaterSource(data);

				const expected: Pick<FhsInputSchema, "ColdWaterSource"> = {
					ColdWaterSource: coldWaterSourceMainsWater.ColdWaterSource,
				};

				expect(result).toEqual(expected);
			});
		});
	});

	describe("outlets", () => {
		it("maps hot water outlets input state to FHS input request", () => {
			// Arrange
			const mixedShower: EcaasForm<MixedShowerData> = {
				...baseForm,
				data: {
					id: "shower1",
					name: "shower1",
					flowRate: 3,
					typeOfHotWaterOutlet: "mixedShower",
					coldWaterSource: "mainsWater",
					wwhrs: false,
					isAirPressureShower: false,
				},
			};

			const electricShower: EcaasForm<ElectricShowerData> = {
				...baseForm,
				data: {
					id: "shower2",
					name: "shower2",
					ratedPower: 10,
					typeOfHotWaterOutlet: "electricShower",
					coldWaterSource: "mainsWater",
				},
			};

			const bath: EcaasForm<BathData> = {
				...baseForm,
				data: {
					id: "bath1",
					name: "bath1",
					size: 70,
					typeOfHotWaterOutlet: "bath",
					coldWaterSource: "mainsWater",
				},
			};

			const other: EcaasForm<OtherHotWaterOutletData> = {
				...baseForm,
				data: {
					id: "other1",
					name: "other1",
					flowRate: 4,
					typeOfHotWaterOutlet: "otherHotWaterOutlet",
					coldWaterSource: "mainsWater",
				},
			};

			store.$patch({
				domesticHotWater: {
					waterStorage: {
						data: [storageTank],
						complete: true,
					},
					hotWaterOutlets: { data: [mixedShower, electricShower, bath, other], complete: true },
					pipework: {
						data: [],
						complete: true,
					},
					heatSources: {
						data: [heatPump],
						complete: true,
					},
				},
			});

			// Acts
			const result = mapDomesticHotWaterData(resolveState(store.$state));

			// Assert
			const expectedResult: Pick<FhsInputSchema, "HotWaterDemand"> = {
				HotWaterDemand: {
					Shower: {
						"shower1": {
							type: "MixerShower",
							flowrate: 3,
							allow_low_flowrate: false,
							ColdWaterSource: "mains water",
							HotWaterSource: "hw cylinder",
						},
						"shower2": {
							type: "InstantElecShower",
							rated_power: 10,
							ColdWaterSource: "mains water",
							EnergySupply: "mains elec",
						},
					},
					Bath: {
						"bath1": {
							ColdWaterSource: "mains water",
							size: 70,
							HotWaterSource: "hw cylinder",
						},
					},
					Other: {
						"other1": {
							ColdWaterSource: "mains water",
							flowrate: 4,
							HotWaterSource: "hw cylinder",
						},
					},
				},
			};

			expect(result["HotWaterDemand"]).toEqual(expectedResult["HotWaterDemand"]);
		});

		describe("mixed showers with WWHRS", () => {
			it("maps WWHRS name", () => {
				const mixedShower: EcaasForm<MixedShowerData> = {
					...baseForm,
					data: {
						id: "shower-wwhrs-a",
						name: "shower-wwhrs-a",
						flowRate: 8,
						wwhrs: true,
						associatedWwhrs: wwhrs.data.id,
						typeOfHotWaterOutlet: "mixedShower",
						coldWaterSource: "mainsWater",
						isAirPressureShower: false,
					},
				};

				store.$patch({
					domesticHotWater: {
						hotWaterOutlets: { data: [mixedShower], complete: true },
						wwhrs: { data: [wwhrs], complete: true },
						pipework: { data: [], complete: true },
						heatSources: { data: [combiBoiler], complete: true },
						waterStorage: { data: [], complete: true },
					},
				});

				const result = mapDomesticHotWaterData(resolveState(store.$state));
				const expectedShower: SchemaMixerShower = {
					type: "MixerShower",
					ColdWaterSource: "mains water",
					flowrate: 8,
					allow_low_flowrate: false,
					HotWaterSource: "hw cylinder",
					WWHRS: wwhrs.data.name,
				};

				expect(result.HotWaterDemand?.Shower?.["shower-wwhrs-a"]).toEqual(expectedShower);
				expect(result.WWHRS?.[wwhrs.data.name]).toEqual({
					product_reference: "1000",
					ColdWaterSource: "mains water",
				});
			});

			it("maps mixed shower with air pump", () => {
				const mixedShower: EcaasForm<MixedShowerData> = {
					...baseForm,
					data: {
						id: "shower-air-pump",
						name: "shower-air-pump",
						wwhrs: false,
						typeOfHotWaterOutlet: "mixedShower",
						coldWaterSource: "mainsWater",
						isAirPressureShower: true,
						airPressureShowerProductReference: "AIR-PUMP-123",
					},
				};

				store.$patch({
					domesticHotWater: {
						hotWaterOutlets: { data: [mixedShower], complete: true },
						pipework: { data: [], complete: true },
						heatSources: { data: [heatPump], complete: true },
						waterStorage: { data: [storageTank], complete: true },
					},
				});

				const result = mapDomesticHotWaterData(resolveState(store.$state));

				const expectedShowerAirPump = {
					type: "MixerShower",
					ColdWaterSource: "mains water",
					allow_low_flowrate: true,
					HotWaterSource: "hw cylinder",
					product_reference: "AIR-PUMP-123",
				} as const satisfies SchemaMixerShower;
				expect(result.HotWaterDemand?.Shower?.["shower-air-pump"]).toEqual(expectedShowerAirPump);
			});
		});

		describe("mixed showers without WWHRS", () => {
			it("maps mixed shower with hotWaterSource but no WWHRS", () => {
				const mixedShower: EcaasForm<MixedShowerData> = {
					...baseForm,
					data: {
						id: "shower-no-wwhrs",
						name: "shower-no-wwhrs",
						flowRate: 7,
						wwhrs: false,
						typeOfHotWaterOutlet: "mixedShower",
						coldWaterSource: "mainsWater",
						isAirPressureShower: false,
					},
				};

				store.$patch({
					domesticHotWater: {
						hotWaterOutlets: { data: [mixedShower], complete: true },
						pipework: { data: [], complete: true },
						heatSources: { data: [heatPump], complete: true },
						waterStorage: { data: [storageTank], complete: true },
					},
				});

				const result = mapDomesticHotWaterData(resolveState(store.$state));

				const shower = result.HotWaterDemand?.Shower?.["shower-no-wwhrs"];
				const expectedShowerNoWwhrs = {
					type: "MixerShower",
					ColdWaterSource: "mains water",
					flowrate: 7,
					allow_low_flowrate: false,
					HotWaterSource: "hw cylinder",
				} as const satisfies SchemaMixerShower;
				expect(shower).toEqual(expectedShowerNoWwhrs);
				expect(shower).not.toHaveProperty("WWHRS");
			});
		});

		describe("edge cases", () => {
			//not sure it should handle empty arrays actually - maybe just throw?
			it("handles empty outlet arrays", () => {
				store.$patch({
					domesticHotWater: {
						hotWaterOutlets: { data: [], complete: true },
						pipework: { data: [], complete: true },
						heatSources: { data: [heatPump], complete: true },
						waterStorage: { data: [storageTank], complete: true },
					},
				});

				const result = mapDomesticHotWaterData(resolveState(store.$state));

				expect(result.HotWaterDemand?.Shower).toEqual({});
				expect(result.HotWaterDemand?.Bath).toEqual({});
				expect(result.HotWaterDemand?.Other).toEqual({});
			});

			it("handles multiple outlets with varied configurations", () => {
				const mixedShowerWithWwhrs: EcaasForm<MixedShowerData> = {
					...baseForm,
					data: {
						id: "shower1",
						name: "shower1",
						flowRate: 8,
						wwhrs: true,
						associatedWwhrs: wwhrs.data.id,
						typeOfHotWaterOutlet: "mixedShower",
						coldWaterSource: "mainsWater",
						isAirPressureShower: false,
					},
				};

				const mixedShowerNoWwhrs: EcaasForm<MixedShowerData> = {
					...baseForm,
					data: {
						id: "shower2",
						name: "shower2",
						flowRate: 6,
						wwhrs: false,
						typeOfHotWaterOutlet: "mixedShower",
						coldWaterSource: "mainsWater",
						isAirPressureShower: false,
					},
				};

				const electricShower: EcaasForm<ElectricShowerData> = {
					...baseForm,
					data: {
						id: "elec1",
						name: "elec1",
						ratedPower: 9.5,
						typeOfHotWaterOutlet: "electricShower",
						coldWaterSource: "mainsWater",
					},
				};

				// const hwSource1: EcaasForm<DomesticHotWaterHeatSourceData> = {
				// 	...baseForm,
				// 	data: {
				// 		id: "dhwsource1",
				// 		isExistingHeatSource: true,
				// 		heatSourceId: "source1",
				// 		coldWaterSource: "mainsWater",
				// 	},
				// };

				const hwSource2: EcaasForm<DomesticHotWaterHeatSourceData> = {
					...baseForm,
					data: {
						id: heatSourceId,
						isExistingHeatSource: false,
						heatSourceId: "NEW_HEAT_SOURCE",
						typeOfHeatSource: "heatPump",
						name: "source2",
						productReference: "HP-67890",
						typeOfHeatPump: "groundSource",
						energySupply: "electricity",
						maxFlowTemp: unitValue(30, celsius),
					},
				};

				store.$patch({
					domesticHotWater: {
						hotWaterOutlets: {
							data: [mixedShowerWithWwhrs, mixedShowerNoWwhrs, electricShower],
							complete: true,
						},
						wwhrs: { data: [wwhrs], complete: true },
						pipework: { data: [], complete: true },
						heatSources: { data: [hwSource2], complete: true },
						waterStorage: { data: [storageTank], complete: true },
					},
				});

				const resolvedState = resolveState(store.$state);

				const result = mapDomesticHotWaterData(resolvedState);
				const expectedShower1 = {
					type: "MixerShower",
					ColdWaterSource: "mains water",
					flowrate: 8,
					allow_low_flowrate: false,
					HotWaterSource: "hw cylinder",
					WWHRS: wwhrs.data.name,
				} as const satisfies SchemaMixerShower;
				expect(result.HotWaterDemand?.Shower?.["shower1"]).toEqual(expectedShower1);
				expect(result.WWHRS?.[wwhrs.data.name]).toEqual({
					product_reference: "1000",
					ColdWaterSource: "mains water",
				});

				const expectedShower2 = {
					type: "MixerShower",
					ColdWaterSource: "mains water",
					flowrate: 6,
					allow_low_flowrate: false,
					HotWaterSource: "hw cylinder",
				} as const satisfies SchemaMixerShower;
				expect(result.HotWaterDemand?.Shower?.["shower2"]).toEqual(expectedShower2);

				expect(result.HotWaterDemand?.Shower?.["elec1"]).toEqual({
					type: "InstantElecShower",
					ColdWaterSource: "mains water",
					rated_power: 9.5,
					EnergySupply: "mains elec",
				});
			});
		});
	});
});