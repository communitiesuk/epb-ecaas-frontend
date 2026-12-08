import type { SchemaBoilerWithProductReference, SchemaHeatSourceWetHeatPumpInput } from "~/schema/aliases";
import type { HeatEmittingData, WetDistributionEmitterData } from "~/stores/ecaasStore.schema";
import { asMetres, millimetre } from "~/utils/units/length";
import { kilowatt } from "~/utils/units/power";
import { celsius } from "~/utils/units/temperature";
import { unitValue } from "~/utils/units/units";
import type { SchemaElecStorageHeaterWithProductReference, SchemaWetDistribution } from "../schema/api-schema.types";
import { defaultElectricityEnergySupplyName, defaultZoneName } from "./common";
import {
	mapBoilers,
	mapElectricStorageHeaters,
	mapHeatBatteries,
	mapHeatPumps,
	mapHIUs,
	mapInstantElectricHeaters,
	mapSpaceHeatSystem,
	mapWarmAirHeater,
	mapWetDistributions,
} from "./spaceHeatingMapper";

describe("Space heating - heat sources", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	describe("mapHeatPumps", () => {
		const heatPumpWithProductReference1: HeatSourceData = {
			id: "heatPump1Id",
			name: "Air source heat pump",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "airSource",
			productReference: "1234",
			maxFlowTemp: unitValue(30, celsius),
		};

		const heatPumpWithProductReference2: HeatSourceData = {
			id: "heatPump2Id",
			name: "Booster heat pump",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "booster",
			productReference: "5678",
			associatedHeatNetworkId: "heatNetwork123",
			maxFlowTemp: unitValue(30, celsius),
		};

		describe("with product references", () => {
			test("maps stored heatpump data to fit schema", () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithProductReference1, complete: true }],
							complete: true,
						},
					},
				});
				const expectedHeatPump: SchemaHeatSourceWetHeatPumpInput = {
					type: "HeatPump",
					product_reference: heatPumpWithProductReference1.productReference,
					EnergySupply: defaultElectricityEnergySupplyName,
					is_heat_network: false,
				};
				const expectedForSchema = {
					[heatPumpWithProductReference1.name]: expectedHeatPump,
				};
				const resolvedState = resolveState(store.$state);

				const actual = mapHeatPumps(resolvedState);
				expect(actual).toEqual(expectedForSchema);
			});

			test("maps a heat pump with a buffer tank", () => {
				const heatPumpWithBufferTank: HeatSourceData = {
					...heatPumpWithProductReference1,
					hasBufferTank: true,
					bufferTankDailyEnergyLoss: unitValue(2.5, "kilowatt-hour"),
					bufferTankVolume: unitValue(100, "litres"),
					bufferTankPumpFlowRate: unitValue(12, "litres per minute"),
					bufferTankPumpPower: unitValue(0.5, "kilowatt"),
				};
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithBufferTank, complete: true }],
							complete: true,
						},
					},
				});

				expect(mapHeatPumps(resolveState(store.$state))).toEqual({
					[heatPumpWithBufferTank.name]: {
						type: "HeatPump",
						product_reference: heatPumpWithBufferTank.productReference,
						EnergySupply: defaultElectricityEnergySupplyName,
						is_heat_network: false,
						BufferTank: {
							daily_losses: 2.5,
							volume: 100,
							pump_fixed_flow_rate: 12,
							pump_power_at_flow_rate: 0.5,
						},
					},
				});
			});

			test("maps heat pump connected to a heat network", () => {
				const heatNetwork: HeatNetworkData = {
					id: "heatNetwork1Id",
					name: "Communal heat network",
					typeOfHeatNetwork: "communalHeatNetwork",
					productReference: "9999",
					subHeatNetworkName: "subHeatNetwork1Name",
					boosterHeatPump: true,
				};

				const boosterHeatPumpConnectedToNetwork: HeatSourceData = {
					id: "heatPump3Id",
					name: "Heat pump on network",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "booster",
					productReference: "9999",
					maxFlowTemp: unitValue(30, celsius),
					associatedHeatNetworkId: "heatNetwork1Id",
				};
				store.$patch({
					spaceHeating: {
						heatNetworks: {
							data: [{ data: heatNetwork, complete: true }],
							complete: true,
						},
						heatSource: {
							data: [{ data: boosterHeatPumpConnectedToNetwork, complete: true }],
							complete: true,
						},
					},
				});
				const expectedHeatPump: SchemaHeatSourceWetHeatPumpInput = {
					type: "HeatPump",
					product_reference: "9999",
					EnergySupply: "mains elec",
					is_heat_network: true,
					heat_network_type: "communal",
					heat_network_reference: "9999",
					sub_heat_network_name: "subHeatNetwork1Name",
				};
				const resolvedState = resolveState(store.$state);
				const actual = mapHeatPumps(resolvedState);
				expect(actual).toEqual({
					[boosterHeatPumpConnectedToNetwork.name]: expectedHeatPump,
				});
			});

			test("maps heat pump not connected to a heat network", () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithProductReference1, complete: true }],
							complete: true,
						},
					},
				});
				const expectedHeatPump: SchemaHeatSourceWetHeatPumpInput = {
					type: "HeatPump",
					product_reference: heatPumpWithProductReference1.productReference,
					EnergySupply: defaultElectricityEnergySupplyName,
					is_heat_network: false,
				};
				const resolvedState = resolveState(store.$state);
				const actual = mapHeatPumps(resolvedState);
				expect(actual).toEqual({
					[heatPumpWithProductReference1.name]: expectedHeatPump,
				});
			});


			test("handles multiple heat pumps including a booster heat pump", () => {
				const heatNetwork: HeatNetworkData = {
					id: "heatNetwork123",
					name: "Communal heat network",
					typeOfHeatNetwork: "communalHeatNetwork",
					subHeatNetworkName: "subHeatNetwork1Name",
					productReference: "9999",
					boosterHeatPump: true,
				};

				store.$patch({
					spaceHeating: {
						heatNetworks: {
							data: [
								{
									data: heatNetwork,
									complete: true,
								},
							],
							complete: true,
						},
						heatSource: {
							data: [
								{ data: heatPumpWithProductReference1, complete: true },
								{ data: heatPumpWithProductReference2, complete: true },
							],
							complete: true,
						},
					},
				});

				const expectedHeatPump1: SchemaHeatSourceWetHeatPumpInput = {
					type: "HeatPump",
					product_reference: heatPumpWithProductReference1.productReference,
					EnergySupply: defaultElectricityEnergySupplyName,
					is_heat_network: false,
				};

				const expectedHeatPump2: SchemaHeatSourceWetHeatPumpInput = {
					type: "HeatPump",
					product_reference: heatPumpWithProductReference2.productReference,
					EnergySupply: defaultElectricityEnergySupplyName,
					is_heat_network: true,
					heat_network_type: "communal",
					heat_network_reference: "9999",
					sub_heat_network_name: "subHeatNetwork1Name",
				};

				const expectedForSchema = {
					[heatPumpWithProductReference1.name]: expectedHeatPump1,
					[heatPumpWithProductReference2.name]: expectedHeatPump2,
				};


				const resolvedState = resolveState(store.$state);

				const actual = mapHeatPumps(resolvedState);
				expect(actual).toEqual(expectedForSchema);
			});

			test("throws an error when booster heat pump has no associated heat network", () => {
				const invalidBoosterHeatPump: HeatSourceData = {
					id: "booster-no-network",
					name: "Booster heat pump",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "booster",
					productReference: "BOOSTER-123",
					maxFlowTemp: unitValue(30, celsius),
				} as HeatSourceData;

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: invalidBoosterHeatPump, complete: true }],
							complete: true,
						},
					},
				});

				expect(() => mapHeatPumps(resolveState(store.$state)))
					.toThrow();
			});

			test("throws an error when booster heat pump references missing heat network", () => {
				const boosterHeatPump: HeatSourceData = {
					id: "booster-id",
					name: "Booster heat pump",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "booster",
					productReference: "BOOSTER-123",
					associatedHeatNetworkId: "missing-network",
					maxFlowTemp: unitValue(30, celsius),
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: boosterHeatPump, complete: true }],
							complete: true,
						},
						heatNetworks: {
							data: [],
							complete: true,
						},
					},
				});

				expect(() => mapHeatPumps(resolveState(store.$state)))
					.toThrow(
						"Expected associated heat network missing-network to exist",
					);
			});
		});
	});

	describe("mapBoilers", () => {
		describe("with product references", () => {
			const boiler1: HeatSourceData = {
				id: "boilerId1",
				name: "Combi boiler",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "combiBoiler",
				productReference: "1234",
				needsSpecifiedLocation: true,
				specifiedLocation: "internal",
				maxFlowTemp: unitValue(22, celsius),
			};

			const boiler2: HeatSourceData = {
				id: "boilerId2",
				name: "Regular boiler",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "regularBoiler",
				productReference: "5678",
				needsSpecifiedLocation: false,
				maxFlowTemp: unitValue(18, celsius),
			};

			test("maps stored boiler data to fit schema", () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: boiler1, complete: true }],
							complete: true,
						},
					},
				});

				const expectedForSchema = {
					[boiler1.name]: {
						type: "Boiler",
						product_reference: boiler1.productReference,
						specified_location: "internal",
						EnergySupply: "mains elec", // todo review
						is_heat_network: false,
					} as const satisfies SchemaBoilerWithProductReference,
				};
				const resolvedState = resolveState(store.$state);

				const actual = mapBoilers(resolvedState);
				expect(actual).toEqual(expectedForSchema);
			});

			test("handles multiple boilers", () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [
								{ data: boiler1, complete: true },
								{ data: boiler2, complete: true },
							],
							complete: true,
						},
					},
				});

				const expectedForSchema = {
					[boiler1.name]: {
						type: "Boiler",
						product_reference: boiler1.productReference,
						specified_location: "internal",
						EnergySupply: "mains elec", //todo review
						is_heat_network: false,
					} as const satisfies SchemaBoilerWithProductReference,
					[boiler2.name]: {
						type: "Boiler",
						product_reference: boiler2.productReference,
						EnergySupply: "mains elec", //todo review
						is_heat_network: false,
					} as const satisfies SchemaBoilerWithProductReference,
				};

				const resolvedState = resolveState(store.$state);

				const actual = mapBoilers(resolvedState);
				expect(actual).toEqual(expectedForSchema);
			});
		});
	});

	describe("mapHeatBatteries", () => {
		const heatBattery1: HeatSourceData = {
			id: "heatBatteryId1",
			name: "Pcm heat battery",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryPcm",
			chargingSource: "electricity",
			productReference: "1234",
			maxFlowTemp: unitValue(32, celsius),
			numberOfUnits: 1,
		};

		const heatBattery2: HeatSourceData = {
			id: "heatBatteryId2",
			name: "Dry core heat battery",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryDryCore",
			productReference: "5678",
			numberOfUnits: 2,
			maxFlowTemp: unitValue(30, celsius),
		};

		test("maps stored pcm heat battery data to fit schema", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBattery1, complete: true }],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[heatBattery1.name]: {
					type: "HeatBattery",
					battery_type: "pcm",
					number_of_units: 1,
					product_reference: heatBattery1.productReference,
					EnergySupply: defaultElectricityEnergySupplyName,
					is_heat_network: false,
				},
			};
			const resolvedState = resolveState(store.$state);

			const actual = mapHeatBatteries(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});

		test("maps stored dry core heat battery data to fit schema", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBattery2, complete: true }],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[heatBattery2.name]: {
					type: "HeatBattery",
					battery_type: "dry_core",
					number_of_units: 2,
					EnergySupply: defaultElectricityEnergySupplyName,
					product_reference: heatBattery2.productReference,
					is_heat_network: false,
				},
			};

			const resolvedState = resolveState(store.$state);

			const actual = mapHeatBatteries(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});

		test("handles multiple heat batteries", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [
							{ data: heatBattery1, complete: true },
							{ data: heatBattery2, complete: true },
						],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[heatBattery1.name]: {
					type: "HeatBattery",
					battery_type: "pcm",
					number_of_units: 1,
					product_reference: heatBattery1.productReference,
					EnergySupply: defaultElectricityEnergySupplyName,
					is_heat_network: false,
				},
				[heatBattery2.name]: {
					type: "HeatBattery",
					battery_type: "dry_core",
					number_of_units: 2,
					EnergySupply: defaultElectricityEnergySupplyName,
					product_reference: heatBattery2.productReference,
					is_heat_network: false,
				},
			};

			const resolvedState = resolveState(store.$state);
			const actual = mapHeatBatteries(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
	});

	describe("mapHIUs - heat network connection", () => {
		const hiu: HeatSourceData = {
			id: "hiu1",
			name: "HIU 1",
			typeOfHeatSource: "heatInterfaceUnit",
			maxFlowTemp: unitValue(50, celsius),
			buildingLevelLosses: unitValue(100, kilowatt),
			associatedHeatNetworkId: "hn2",
			productReference: "HIU-123",
		};
		const heatNetwork: HeatNetworkData = {
			id: "hn2",
			name: "Sleeved DHN",
			typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
			productReference: "SHDN-123",
			subHeatNetworkName: "shn1",
		};

		test("maps HIU connected to heat network", () => {
			const hiuConnected = { ...hiu, associatedHeatNetworkId: "hn2" };
			store.$patch({
				dwellingDetails: {
					generalSpecifications: {
						data: { typeOfDwelling: "flat" },
						complete: true,
					},
				},
				spaceHeating: {
					heatNetworks: {
						data: [{ data: heatNetwork, complete: true }],
						complete: true,
					},
					heatSource: {
						data: [{ data: hiuConnected, complete: true }],
						complete: true,
					},
				},
			});
			const expected = {
				[hiu.name]: {
					type: "HIU",
					product_reference: hiu.productReference,
					building_level_distribution_losses: typeof hiu.buildingLevelLosses === "object" && hiu.buildingLevelLosses !== null && "amount" in hiu.buildingLevelLosses ? hiu.buildingLevelLosses.amount : hiu.buildingLevelLosses,
					is_heat_network: true,
					heat_network_type: "sleeved DHN",
					EnergySupply: defaultElectricityEnergySupplyName,
					heat_network_reference: "SHDN-123",
					sub_heat_network_name: heatNetwork.subHeatNetworkName,
				},
			};
			const resolvedState = resolveState(store.$state);
			const actual = mapHIUs(resolvedState);
			expect(actual).toEqual(expected);
		});

		// TODO: Remove building_level_distribution_losses from the expected result when Alpha 8 makes this field optional.
		test("maps building level losses as 0 for an HIU in a house", () => {
			store.$patch({
				dwellingDetails: {
					generalSpecifications: {
						data: { typeOfDwelling: "house" },
						complete: true,
					},
				},
				spaceHeating: {
					heatNetworks: {
						data: [{ data: heatNetwork, complete: true }],
						complete: true,
					},
					heatSource: {
						data: [{ data: hiu, complete: true }],
						complete: true,
					},
				},
			});

			const resolvedState = resolveState(store.$state);
			const actual = mapHIUs(resolvedState);

			expect(actual).toEqual({
				[hiu.name]: {
					type: "HIU",
					product_reference: hiu.productReference,
					building_level_distribution_losses: 0,
					is_heat_network: true,
					heat_network_type: "sleeved DHN",
					EnergySupply: defaultElectricityEnergySupplyName,
					heat_network_reference: heatNetwork.productReference,
					sub_heat_network_name: heatNetwork.subHeatNetworkName,
				},
			});
		});
	});
});


describe("Space heating - emitters", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	const heatPump: Partial<HeatSourceData> = {
		typeOfHeatPump: "airSource",
		id: "hp1",
		name: "Heat Pump 1",
		maxFlowTemp: unitValue(14, celsius),
	};
	const heatBattery: Partial<HeatSourceData> = {
		typeOfHeatBattery: "heatBatteryPcm",
		id: "hb1",
		name: "Heat Battery 1",
		maxFlowTemp: unitValue(30, celsius),
	};

	const warmAirHeater: HeatEmittingData = {
		id: "wah1",
		name: "Warm Air Heater 1",
		typeOfHeatEmitter: "warmAirHeater",
		convectionFraction: 0.8,
		numOfWarmAirHeaters: 1,
		designTempDiffAcrossEmitters: 15,
		heatSource: heatBattery.id!,
	};

	const instantElectricHeater: HeatEmittingData = {
		id: "ieh1",
		name: "Instant Electric Heater",
		typeOfHeatEmitter: "instantElectricHeater",
		convectiveType: "Ceiling heating, radiant ceiling electric heating",
		numOfHeaters: 3,
		ratedPower: 2000,
	};
	const electricStorageHeater: HeatEmittingData = {
		id: "esh1",
		name: "Electric Storage Heater 1",
		typeOfHeatEmitter: "electricStorageHeater",
		productReference: "IEH-123",
		numOfStorageHeaters: 4,
	};
	const radiator: WetDistributionEmitterData = {
		id: "radiator1",
		name: "Radiator 1",
		typeOfHeatEmitter: "radiator",
		productReference: "RAD-123",
		length: unitValue(1000, millimetre),
		numOfRadiators: 1,
	};
	const underFloorHeating: WetDistributionEmitterData = {
		id: "ufh1",
		name: "Underfloor Heating 1",
		typeOfHeatEmitter: "underFloorHeating",
		productReference: "UFH-123",
		areaOfUnderFloorHeating: 50,
	};
	const fanCoil: WetDistributionEmitterData = {
		id: "fanCoil1",
		name: "Fan Coil 1",
		typeOfHeatEmitter: "fanCoil",
		productReference: "FC-123",
		numOfFanCoils: 3,
	};
	const wetDistributionSystemBase = {
		id: "wds1",
		name: "Wet distribution system 1",
		typeOfHeatEmitter: "wetDistributionSystem" as const,
		heatSource: "hp1",
		emitters: [
			radiator,
			underFloorHeating,
			fanCoil,
		],
		percentageRecirculated: 20,
		minFlowTemp: 30,
	};
	const wetDistributionSystemEcoDesign: HeatEmittingData = {
		...wetDistributionSystemBase,
		ecoDesignControllerClass: "2",
		designFlowTemp: 55,
		maxOutdoorTemp: 25,
		minOutdoorTemp: -5,
		designTempDiffAcrossEmitters: 20,
		hasVariableFlowRate: false,
		designFlowRate: 0.1,

	};
	const wetDistributionSystemNoEcoDesign: Extract<HeatEmittingData, { hasVariableFlowRate: false }> = {
		...wetDistributionSystemBase,
		ecoDesignControllerClass: "1",
		designFlowTemp: 80,
		designTempDiffAcrossEmitters: 20,
		hasVariableFlowRate: false,
		designFlowRate: 0.1,
	};
	const wetDistributionSystemVariableFlow: Extract<HeatEmittingData, { hasVariableFlowRate: true }> = {
		...wetDistributionSystemBase,
		ecoDesignControllerClass: "1",
		designFlowTemp: 80,
		designTempDiffAcrossEmitters: 20,
		hasVariableFlowRate: true,
		minFlowRate: 0.05,
		maxFlowRate: 0.15,
	};

	describe("mapWetDistribution", () => {
		it("maps stored wet distribution system data with ecodesign controller to fit schema", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [
							{ data: heatPump as HeatSourceData, complete: true },
							{ data: heatBattery as HeatSourceData, complete: true },
						],
						complete: true,
					},
					heatEmitters: {
						data: [{ data: wetDistributionSystemEcoDesign, complete: true }],
						complete: true,
					},
				},
			});
			const ecoDesignControllerClass = wetDistributionSystemEcoDesign.typeOfHeatEmitter === "wetDistributionSystem" ? +wetDistributionSystemEcoDesign.ecoDesignControllerClass : undefined;

			const expectedForSchema = {
				[wetDistributionSystemEcoDesign.name]: {
					type: "WetDistribution",
					EnergySupply: defaultElectricityEnergySupplyName,
					emitters: [
						{
							product_reference: radiator.productReference,
							wet_emitter_type: "radiator",
							length: asMetres(radiator.length),
						},
						{
							product_reference: underFloorHeating.productReference,
							wet_emitter_type: "ufh",
							emitter_floor_area: underFloorHeating.areaOfUnderFloorHeating,
						},
						{
							product_reference: fanCoil.productReference,
							wet_emitter_type: "fancoil",
							n_units: fanCoil.numOfFanCoils,
						},
					],
					variable_flow: wetDistributionSystemEcoDesign.hasVariableFlowRate,
					design_flow_rate: wetDistributionSystemEcoDesign.designFlowRate,
					design_flow_temp: wetDistributionSystemEcoDesign.designFlowTemp,
					temp_diff_emit_dsgn: wetDistributionSystemEcoDesign.designTempDiffAcrossEmitters,
					HeatSource: {
						name: heatPump.name,
						temp_flow_limit_upper: heatPump.maxFlowTemp?.amount,
					},
					ecodesign_controller: {
						ecodesign_control_class: ecoDesignControllerClass,
						"max_outdoor_temp": 25,
						"min_flow_temp": 30,
						"min_outdoor_temp": - 5,
					},
					Zone: defaultZoneName,
					bypass_fraction_recirculated: wetDistributionSystemEcoDesign.percentageRecirculated / 100,
				},
			} as Record<string, SchemaWetDistribution>;
			const resolvedState = resolveState(store.$state);

			const actual = mapWetDistributions(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
		it("maps stored wet distribution system data without ecodesign controller to fit schema", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump as HeatSourceData, complete: true }],
						complete: true,
					},
					heatEmitters: {
						data: [{ data: wetDistributionSystemNoEcoDesign, complete: true }],
						complete: true,
					},
				},
			});
			const ecoDesignControllerClass = wetDistributionSystemNoEcoDesign.typeOfHeatEmitter === "wetDistributionSystem" ? +wetDistributionSystemNoEcoDesign.ecoDesignControllerClass : undefined;
			const expectedForSchema = {
				[wetDistributionSystemNoEcoDesign.name]: {
					type: "WetDistribution",
					EnergySupply: defaultElectricityEnergySupplyName,
					emitters: [
						{
							product_reference: radiator.productReference,
							wet_emitter_type: "radiator",
							length: asMetres(radiator.length),
						},
						{
							product_reference: underFloorHeating.productReference,
							wet_emitter_type: "ufh",
							emitter_floor_area: underFloorHeating.areaOfUnderFloorHeating,
						},
						{
							product_reference: fanCoil.productReference,
							wet_emitter_type: "fancoil",
							n_units: fanCoil.numOfFanCoils,
						},
					],
					variable_flow: wetDistributionSystemNoEcoDesign.hasVariableFlowRate,
					design_flow_rate: wetDistributionSystemNoEcoDesign.designFlowRate,
					design_flow_temp: wetDistributionSystemNoEcoDesign.designFlowTemp,
					temp_diff_emit_dsgn: wetDistributionSystemNoEcoDesign.designTempDiffAcrossEmitters,
					HeatSource: {
						name: heatPump.name,
						temp_flow_limit_upper: heatPump.maxFlowTemp?.amount,
					},
					ecodesign_controller: {
						ecodesign_control_class: ecoDesignControllerClass,
					},
					Zone: defaultZoneName,
					bypass_fraction_recirculated: wetDistributionSystemNoEcoDesign.percentageRecirculated / 100,
				},
			} as Record<string, SchemaWetDistribution>;
			const resolvedState = resolveState(store.$state);

			const actual = mapWetDistributions(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
		it("maps stored wet distribution system data with variable flow to fit schema", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump as HeatSourceData, complete: true }],
						complete: true,
					},
					heatEmitters: {
						data: [{ data: wetDistributionSystemVariableFlow, complete: true }],
						complete: true,
					},
				},
			});
			const expectedForSchema = {
				[wetDistributionSystemVariableFlow.name]: {
					type: "WetDistribution",
					EnergySupply: defaultElectricityEnergySupplyName,
					emitters: [
						{
							product_reference: radiator.productReference,
							wet_emitter_type: "radiator",
							length: asMetres(radiator.length),
						},
						{
							product_reference: underFloorHeating.productReference,
							wet_emitter_type: "ufh",
							emitter_floor_area: underFloorHeating.areaOfUnderFloorHeating,
						},
						{
							product_reference: fanCoil.productReference,
							wet_emitter_type: "fancoil",
							n_units: fanCoil.numOfFanCoils,
						},
					],
					variable_flow: wetDistributionSystemVariableFlow.hasVariableFlowRate,
					min_flow_rate: wetDistributionSystemVariableFlow.minFlowRate,
					max_flow_rate: wetDistributionSystemVariableFlow.maxFlowRate,
					design_flow_temp: wetDistributionSystemVariableFlow.designFlowTemp,
					temp_diff_emit_dsgn: wetDistributionSystemVariableFlow.designTempDiffAcrossEmitters,
					HeatSource: {
						name: heatPump.name,
						temp_flow_limit_upper: heatPump.maxFlowTemp?.amount,
					},
					ecodesign_controller: {
						ecodesign_control_class: +wetDistributionSystemVariableFlow.ecoDesignControllerClass,
					},
					Zone: defaultZoneName,
					bypass_fraction_recirculated: wetDistributionSystemVariableFlow.percentageRecirculated / 100,
				},
			} as Record<string, SchemaWetDistribution>;
			const resolvedState = resolveState(store.$state);

			const actual = mapWetDistributions(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
		it("maps multiple wet distribution systems", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [
							{ data: heatPump as HeatSourceData, complete: true },
							{ data: { ...heatPump, name: "Heat Pump 2", id: "2" } as HeatSourceData, complete: true },
						],
						complete: true,
					},
					heatEmitters: {
						data: [
							{ data: { ...wetDistributionSystemEcoDesign } as HeatEmittingData, complete: true },
							{ data: { ...wetDistributionSystemNoEcoDesign, heatSource: "2" } as HeatEmittingData, complete: true },
						],
						complete: true,
					},
				},
			});
			const expectedForSchema = {
				[wetDistributionSystemEcoDesign.name]: {
					type: "WetDistribution",
					EnergySupply: defaultElectricityEnergySupplyName,
					emitters: [
						{
							product_reference: radiator.productReference,
							wet_emitter_type: "radiator",
							length: asMetres(radiator.length),
						},
						{
							product_reference: underFloorHeating.productReference,
							wet_emitter_type: "ufh",
							emitter_floor_area: underFloorHeating.areaOfUnderFloorHeating,
						},
						{
							product_reference: fanCoil.productReference,
							wet_emitter_type: "fancoil",
							n_units: fanCoil.numOfFanCoils,
						},
					],
					variable_flow: wetDistributionSystemEcoDesign.hasVariableFlowRate,
					design_flow_rate: wetDistributionSystemEcoDesign.designFlowRate,
					design_flow_temp: wetDistributionSystemEcoDesign.designFlowTemp,
					temp_diff_emit_dsgn: wetDistributionSystemEcoDesign.designTempDiffAcrossEmitters,
					HeatSource: {
						name: heatPump.name,
						temp_flow_limit_upper: heatPump.maxFlowTemp,
					},
					ecodesign_controller: {
						ecodesign_control_class: +wetDistributionSystemEcoDesign.ecoDesignControllerClass,
						"max_outdoor_temp": 25,
						"min_flow_temp": 30,
						"min_outdoor_temp": - 5,
					},
					Zone: defaultZoneName,
					bypass_fraction_recirculated: wetDistributionSystemEcoDesign.percentageRecirculated / 100,
				},
				[wetDistributionSystemNoEcoDesign.name]: {
					type: "WetDistribution",
					EnergySupply: defaultElectricityEnergySupplyName,
					emitters: [
						{
							product_reference: radiator.productReference,
							wet_emitter_type: "radiator",
							length: asMetres(radiator.length),
						},
						{
							product_reference: underFloorHeating.productReference,
							wet_emitter_type: "ufh",
							emitter_floor_area: underFloorHeating.areaOfUnderFloorHeating,
						},
						{
							product_reference: fanCoil.productReference,
							wet_emitter_type: "fancoil",
							n_units: fanCoil.numOfFanCoils,
						},
					],
					variable_flow: wetDistributionSystemNoEcoDesign.hasVariableFlowRate,
					design_flow_rate: wetDistributionSystemNoEcoDesign.designFlowRate,
					design_flow_temp: wetDistributionSystemNoEcoDesign.designFlowTemp,
					temp_diff_emit_dsgn: wetDistributionSystemNoEcoDesign.designTempDiffAcrossEmitters,
					HeatSource: {
						name: "Heat Pump 2",
						temp_flow_limit_upper: heatPump.maxFlowTemp?.amount,
					},
					ecodesign_controller: {
						ecodesign_control_class: +wetDistributionSystemNoEcoDesign.ecoDesignControllerClass,
					},
					Zone: defaultZoneName,
					bypass_fraction_recirculated: wetDistributionSystemNoEcoDesign.percentageRecirculated / 100,
				},
			} as Record<string, SchemaWetDistribution>;
			const resolvedState = resolveState(store.$state);

			const actual = mapWetDistributions(resolvedState);
			expect(actual).toEqual(expectedForSchema);

		});
		it("expands multiple radiators into separate emitter entries", () => {
			const multipleRadiators: WetDistributionEmitterData = {
				id: "radiator2",
				name: "Radiator 2",
				typeOfHeatEmitter: "radiator",
				productReference: "RAD-456",
				length: unitValue(500, millimetre),
				numOfRadiators: 3,
			};
			const wetDistributionWithMultipleRadiators: HeatEmittingData = {
				...wetDistributionSystemBase,
				emitters: [multipleRadiators],
				ecoDesignControllerClass: "1",
				designFlowTemp: 80,
				designTempDiffAcrossEmitters: 20,
				hasVariableFlowRate: false,
				designFlowRate: 0.1,
			};
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump as HeatSourceData, complete: true }],
						complete: true,
					},
					heatEmitters: {
						data: [{ data: wetDistributionWithMultipleRadiators, complete: true }],
						complete: true,
					},
				},
			});
			const resolvedState = resolveState(store.$state);
			const actual = mapWetDistributions(resolvedState);

			const emitters = actual[wetDistributionWithMultipleRadiators.name]?.emitters;
			expect(emitters).toHaveLength(3);
			expect(emitters).toEqual([
				{
					product_reference: "RAD-456",
					wet_emitter_type: "radiator",
					length: asMetres(unitValue(500, millimetre)),
				},
				{
					product_reference: "RAD-456",
					wet_emitter_type: "radiator",
					length: asMetres(unitValue(500, millimetre)),
				},
				{
					product_reference: "RAD-456",
					wet_emitter_type: "radiator",
					length: asMetres(unitValue(500, millimetre)),
				},
			]);
		});
	});
	describe("instantElectricHeaters", () => {
		test("maps stored instant electric heater data", () => {
			store.$patch({
				spaceHeating: {
					heatEmitters: {
						data: [{ data: instantElectricHeater, complete: true }],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[`${instantElectricHeater.name} 1`]: {
					type: "InstantElecHeater",
					rated_power: instantElectricHeater.ratedPower,
					convective_type: "Ceiling heating, radiant ceiling electric heating",
					EnergySupply: defaultElectricityEnergySupplyName,
				},
				[`${instantElectricHeater.name} 2`]: {
					type: "InstantElecHeater",
					rated_power: instantElectricHeater.ratedPower,
					convective_type: "Ceiling heating, radiant ceiling electric heating",
					EnergySupply: defaultElectricityEnergySupplyName,
				},
				[`${instantElectricHeater.name} 3`]: {
					type: "InstantElecHeater",
					rated_power: instantElectricHeater.ratedPower,
					convective_type: "Ceiling heating, radiant ceiling electric heating",
					EnergySupply: defaultElectricityEnergySupplyName,
				},
			};
			const resolvedState = resolveState(store.$state);
			const actual = mapInstantElectricHeaters(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
	});
	describe("electricStorageHeaters", () => {
		test("maps stored electric storage heater data", () => {
			store.$patch({
				spaceHeating: {
					heatEmitters: {
						data: [{ data: electricStorageHeater, complete: true }],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[electricStorageHeater.name]: {
					type: "ElecStorageHeater",
					product_reference: electricStorageHeater.productReference,
					n_units: electricStorageHeater.numOfStorageHeaters,
					Zone: defaultZoneName,
				} satisfies SchemaElecStorageHeaterWithProductReference,
			};
			const resolvedState = resolveState(store.$state);
			const actual = mapElectricStorageHeaters(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
	});
	describe("warmAirHeater", () => {
		test("maps stored warm air heater data", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [
							{ data: heatPump as HeatSourceData, complete: true },
							{ data: heatBattery as HeatSourceData, complete: true }],
						complete: true,
					},
					heatEmitters: {
						data: [{ data: warmAirHeater, complete: true }],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[warmAirHeater.name]: {
					type: "WarmAir",
					temp_diff_emit_dsgn: warmAirHeater.designTempDiffAcrossEmitters,
					frac_convective: warmAirHeater.convectionFraction,
					HeatSource: {
						name: "Heat Battery 1",
						temp_flow_limit_upper: 30,
					},
				},
			};
			const resolvedState = resolveState(store.$state);

			const actual = mapWarmAirHeater(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});

		test("maps multiple instances of a warm air heater", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [
							{ data: heatPump as HeatSourceData, complete: true },
							{ data: heatBattery as HeatSourceData, complete: true }],
						complete: true,
					},
					heatEmitters: {
						data: [{ data: { ...warmAirHeater, numOfWarmAirHeaters: 2 }, complete: true }],
						complete: true,
					},
				},
			});

			const expectedForSchema = {
				[warmAirHeater.name + " (1)"]: {
					type: "WarmAir",
					temp_diff_emit_dsgn: warmAirHeater.designTempDiffAcrossEmitters,
					frac_convective: warmAirHeater.convectionFraction,
					HeatSource: {
						name: "Heat Battery 1",
						temp_flow_limit_upper: 30,
					},
				},
				[warmAirHeater.name + " (2)"]: {
					type: "WarmAir",
					temp_diff_emit_dsgn: warmAirHeater.designTempDiffAcrossEmitters,
					frac_convective: warmAirHeater.convectionFraction,
					HeatSource: {
						name: "Heat Battery 1",
						temp_flow_limit_upper: 30,
					},
				},
			};
			const resolvedState = resolveState(store.$state);

			const actual = mapWarmAirHeater(resolvedState);
			expect(actual).toEqual(expectedForSchema);
		});
	});



	describe("mapSpaceHeatSystem", () => {
		test("maps a combination of wet distribution, warm air heater, and instant electric heater", () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [
							{ data: heatPump as HeatSourceData, complete: true },
							{ data: heatBattery as HeatSourceData, complete: true },
						],
						complete: true,
					},
					heatEmitters: {
						data: [
							{ data: wetDistributionSystemEcoDesign, complete: true },
							{ data: warmAirHeater, complete: true },
							{ data: instantElectricHeater, complete: true },
						],
						complete: true,
					},
				},
			});

			const resolvedState = resolveState(store.$state);
			const actual = mapSpaceHeatSystem(resolvedState);

			expect(actual.SpaceHeatSystem).toHaveProperty(wetDistributionSystemEcoDesign.name);
			expect(actual.SpaceHeatSystem[wetDistributionSystemEcoDesign.name]).toEqual(
				expect.objectContaining({ type: "WetDistribution" }),
			);

			expect(actual.SpaceHeatSystem).toHaveProperty(warmAirHeater.name);
			expect(actual.SpaceHeatSystem[warmAirHeater.name]).toEqual(
				expect.objectContaining({ type: "WarmAir" }),
			);

			expect(actual.SpaceHeatSystem).toHaveProperty(`${instantElectricHeater.name} 1`);
			expect(actual.SpaceHeatSystem[`${instantElectricHeater.name} 1`]).toEqual(
				expect.objectContaining({ type: "InstantElecHeater" }),
			);
			expect(actual.SpaceHeatSystem).toHaveProperty(`${instantElectricHeater.name} 2`);
			expect(actual.SpaceHeatSystem).toHaveProperty(`${instantElectricHeater.name} 3`);
		});
	});
});