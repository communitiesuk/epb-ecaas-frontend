import { mockNuxtImport, renderSuspended } from "@nuxt/test-utils/runtime";
import userEvent from "@testing-library/user-event";
import { screen, waitFor, within } from "@testing-library/vue";
import { v4 as uuidv4 } from "uuid";
import type { BoilerProduct, DisplayProduct, HotWaterOnlyHeatPumpProduct, HybridHeatPumpProduct, Product } from "~/pcdb/pcdb.types";
import type { DomesticHotWaterHeatSourceData, HeatNetworkData } from "~/stores/ecaasStore.schema";
import { celsius } from "~/utils/units/temperature";
import { litre } from "~/utils/units/volume";
import type { HeatSourceData, WaterStorageData } from "../../../../stores/ecaasStore.schema";
import HeatSourceForm from "./index.vue";

vi.mock("uuid");

// The router only resolves links against full page paths
// so to prevent validation warnings we use full path routes rather than params
const heatSourceRoute = (index: string) => `/domestic-hot-water/heat-sources/${index}`;

const user = userEvent.setup();

const { mockFetch, navigateToMock } = vi.hoisted(() => ({
	navigateToMock: vi.fn(),
	mockFetch: vi.fn(),
}));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useFetch", () => mockFetch);

beforeEach(() => {
	mockFetch.mockReturnValue({
		data: ref(product),
	});
});

afterEach(() => {
	mockFetch.mockReset();
	navigateToMock.mockReset();
});

const product: Partial<Product> = {
	id: "1000",
	brandName: "HEM Default",
	modelName: "Model Name",
};

const existingHeatPumpSpaceHeating1: HeatSourceData = {
	id: "463c94f6-566c-49b2-af27-57e5c68b5c30",
	name: "Heat pump 1",
	typeOfHeatSource: "heatPump",
	typeOfHeatPump: "airSource",
	productReference: "HEATPUMP-LARGE",
	maxFlowTemp: unitValue(7, celsius),
};
const existingHeatPumpSpaceHeating2: HeatSourceData = {
	id: "463c94f6-566c-49b2-af27-57e5c68b5c31",
	name: "Heat pump 2",
	typeOfHeatSource: "heatPump",
	typeOfHeatPump: "airSource",
	productReference: "HEATPUMP-LARGE",
	maxFlowTemp: unitValue(7, celsius),
};

const dhwWithExistingHeatPump: DomesticHotWaterHeatSourceData = {
	id: "463c94f6-566c-49b2-af27-57e5c68b5c62",
	coldWaterSource: "headerTank",
	isExistingHeatSource: true,
	heatSourceId: existingHeatPumpSpaceHeating1.id,
};

const dhwWithNewHeatPump: DomesticHotWaterHeatSourceData = {
	isExistingHeatSource: false,
	heatSourceId: "NEW_HEAT_SOURCE",
	id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
	name: "Heat pump 1",
	typeOfHeatSource: "heatPump",
	typeOfHeatPump: "airSource",
	productReference: "HEATPUMP-SMALL",
	maxFlowTemp: unitValue(7, celsius),
	energySupply: "electricity",
};

const hotWaterOnlyHeatPump: DomesticHotWaterHeatSourceData = {
	isExistingHeatSource: false,
	heatSourceId: "NEW_HEAT_SOURCE",
	id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
	name: "Hot Water Only",
	typeOfHeatSource: "heatPump",
	typeOfHeatPump: "hotWaterOnly",
	productReference: "1000",
	packageProductIds: ["1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b"],
	maxFlowTemp: unitValue(7, celsius),
	energySupply: "electricity",
};

const hybridHeatPump: DomesticHotWaterHeatSourceData = {
	isExistingHeatSource: false,
	heatSourceId: "NEW_HEAT_SOURCE",
	id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
	name: "Hybrid Heat Pump",
	typeOfHeatSource: "heatPump",
	typeOfHeatPump: "hybridHeatPump",
	productReference: "1000",
	packageProductIds: ["1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b"],
	maxFlowTemp: unitValue(7, celsius),
	energySupply: "electricity",
};

const backupBoiler: DomesticHotWaterHeatSourceData = {
	id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b",
	name: "Backup boiler",
	heatSourceId: "NEW_HEAT_SOURCE",
	coldWaterSource: "headerTank",
	isExistingHeatSource: false,
	typeOfHeatSource: "boiler",
	typeOfBoiler: "combiBoiler",
	productReference: "2000",
	needsSpecifiedLocation: true,
	packagedProductReference: "1000",
	maxFlowTemp: unitValue(32, celsius),
	energySupply: "mains_gas",
};

describe("Heat Source Page", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	test("only allows user to choose a hui when a communal heat network is already added", async () => {
		const heatNetwork: EcaasForm<HeatNetworkData> = {
			data: {
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8f",
				name: "Heat Network",
				productReference: "42",
				typeOfHeatNetwork: "communalHeatNetwork",
			},
		};

		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [heatNetwork],
					complete: true,
				},
			},
		});
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
	});

	test("should display the base form when no data has been added ", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		expect(screen.getByTestId("heatSourceId")).toBeDefined();
	});

	test("should not display heat source form when add new heat source option is not selected", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		expect(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE").hasAttribute("checked")).toBe(false);
		expect(screen.queryByTestId("typeOfHeatSource")).toBeNull();
	});

	test("should display heat source form when add new heat source option is selected", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		expect(screen.getByTestId("typeOfHeatSource")).toBeDefined();
	});

	test("HeatInterfaceUnitSection displays when type of heat source is heat interface unit", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{
						data: {
							name: "Heat Network",
							typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
						},
					}],
				},
			},
		});
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});

		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));

		expect(screen.getByTestId("name")).toBeDefined();
		expect(screen.getByTestId("selectHeatInterfaceUnit")).toBeDefined();
		expect(screen.getByTestId("associatedHeatNetwork")).toBeDefined();
		expect(screen.getByTestId("maxFlowTemp")).toBeDefined();
		expect(screen.getByTestId("buildingLevelLosses")).toBeDefined();
		expect(screen.getByTestId("coldWaterSource")).toBeDefined();
	});

	test("heat source data is cleared from store when user picks a different heat source", async () => {
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{ data: existingHeatPumpSpaceHeating1 }, { data: existingHeatPumpSpaceHeating2 }],
				},
			},
			domesticHotWater: {
				heatSources: {
					data: [{ data: dhwWithNewHeatPump }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId(`heatSourceId_${existingHeatPumpSpaceHeating1.id}`));

		expect(store.domesticHotWater.heatSources.data[0]?.data).toEqual(expect.objectContaining({
			isExistingHeatSource: true,
			heatSourceId: existingHeatPumpSpaceHeating1.id,
			id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
		}));
	});

	test("only display the heat source base form when user clicks existing heat source after initially adding a new one", async () => {
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{ data: existingHeatPumpSpaceHeating1 }, { data: existingHeatPumpSpaceHeating2 }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		expect(screen.getByTestId("typeOfHeatSource")).toBeDefined();
		await user.click(screen.getByTestId(`heatSourceId_${existingHeatPumpSpaceHeating1.id}`));
		expect(screen.queryByTestId("typeOfHeatSource")).toBeNull();
	});

	test("once an existing heat source has been selected, it appears greyed out and cannot be selected", async () => {
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{ data: existingHeatPumpSpaceHeating1 }],
				},
			},
			domesticHotWater: {
				heatSources: {
					data: [{ data: dhwWithExistingHeatPump }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		expect(screen.getByTestId(`heatSourceId_${existingHeatPumpSpaceHeating1.id}`)
			.hasAttribute("disabled")).toBeTruthy();
		expect(screen.getByText(`${existingHeatPumpSpaceHeating1.name} (already used for water heating)`).textContent)
			.toBeDefined();
	});

	test("save progress button navigates user to the domestic hot wate overview page", async () => {
		await renderSuspended(HeatSourceForm);
		const saveProgressButton = screen.getByTestId("saveProgress");

		expect(saveProgressButton.getAttribute("href")).toBe("/domestic-hot-water");
	});

	test("save progress button navigates user to the domestic hot wate overview page", async () => {
		await renderSuspended(HeatSourceForm);
		const saveProgressButton = screen.getByTestId("saveProgress");

		expect(saveProgressButton.getAttribute("href")).toBe("/domestic-hot-water");
	});

	test("disables input fields when heat source is created automatically", async () => {
		const createdHeatPump: DomesticHotWaterHeatSourceData = {
			...dhwWithExistingHeatPump,
			createdAutomatically: true,
		};

		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{ data: existingHeatPumpSpaceHeating1 }],
				},
			},
			domesticHotWater: {
				heatSources: {
					data: [{ data: createdHeatPump }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		[createdHeatPump.heatSourceId, "NEW_HEAT_SOURCE"].forEach(option => {
			expect(screen.getByTestId<HTMLInputElement>(`heatSourceId_${option}`).disabled).toBe(true);
		});
	});

	test("displays insets message when linked to a space heating heat source and hot water cylinder", async () => {
		const spaceHeatingHeatPump: HeatSourceData = {
			...existingHeatPumpSpaceHeating1,
			packageProductIds: ["463c95f6-566c-41b2-af27-57e5c68b5c39"],
		};

		const hotWaterCylinder: Partial<WaterStorageData> = {
			id: "463c95f6-566c-41b2-af27-57e5c68b5c39",
			typeOfWaterStorage: "hotWaterCylinder",
			packagedProductReference: existingHeatPumpSpaceHeating1.productReference,
		};

		const domesticHotWaterHeatPump: Partial<DomesticHotWaterHeatSourceData> = {
			id: "473c95f6-566c-41b2-af28-59e5c68b5c39",
			isExistingHeatSource: true,
			heatSourceId: spaceHeatingHeatPump.id,
		};

		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{ data: spaceHeatingHeatPump }],
				},
			},
			domesticHotWater: {
				heatSources: {
					data: [{ data: domesticHotWaterHeatPump }],
				},
				waterStorage: {
					data: [{ data: hotWaterCylinder }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		expect(screen.getByTestId("spaceHeatingHeatSourceWithCylinderInset")).toBeDefined();
	});

	describe("unique name", () => {

		const heatPump: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
			heatSourceId: "NEW_HEAT_SOURCE",
			name: "Heat source 1",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "airSource",
			maxFlowTemp: unitValue(7, celsius),
		};
		const boiler: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "1b73e247-57c5-26b8-1tbd-83tdk333333",
			name: "Heat source 1",
			typeOfHeatSource: "boiler",
			typeOfBoiler: "combiBoiler",
			maxFlowTemp: unitValue(32, celsius),
		};

		const heatBattery: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "1b73e247-57c5-26b8-1tbd-83tdkc8c1111",
			name: "Heat source 1",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryPcm",
		};

		// const heatNetwork: Partial<DomesticHotWaterHeatSourceData> = {
		// 	isExistingHeatSource: false,
		// 	heatSourceId: "NEW_HEAT_SOURCE",
		// 	id: "463c94f6-566c-49b2-af27-57e5c68b5c55",
		// 	name: "Heat source 1",
		// 	typeOfHeatSource: "heatNetwork",
		// 	typeOfHeatNetwork: "communalHeatNetwork",
		// };

		const solarThermalSystem: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3333",
			name: "Heat source 1",
			typeOfHeatSource: "solarThermalSystem",
		};

		const immersionHeater: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "463c94f6-566c-49b2-af27-57e5c888888",
			name: "Heat source 1",
			typeOfHeatSource: "immersionHeater",
		};

		const pointOfUse: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "463c94f6-566c-49b2-af27-57e5c9999999",
			name: "Heat source 1",
			typeOfHeatSource: "pointOfUse",
		};

		it.each([
			["heat pump", heatPump],
			["boiler", boiler],
			["heat battery", heatBattery],
			// ["heat network", heatNetwork],
			["solar thermal system", solarThermalSystem],
			["immersion heater", immersionHeater],
			["point of use", pointOfUse],
		])(
			"check DHW heat sources %s and space heating heat sources to ensure name is unique", async (_name, heatSource) => {

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{
								data: {
									id: "HS-1",
									name: "Heat source 1",
								},
							}],
						},
					},
					domesticHotWater: {
						heatSources: { data: [{ data: heatSource }] },
					},
				});

				await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

				await user.click(screen.getByTestId("saveAndComplete"));
				const nameError = await screen.findByTestId("name_error");
				expect(nameError.innerText).toContain("An element with this name in domestic hot water or space heating already exists. Please enter a unique name.");
			});
	});

	describe("max flow temp input for existing heat source", () => {
		const existingBoilerSpaceHeating: HeatSourceData = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c37",
			name: "Combi boiler",
			typeOfHeatSource: "boiler",
			typeOfBoiler: "combiBoiler",
			productReference: "2000",
			needsSpecifiedLocation: true,
			maxFlowTemp: unitValue(7, celsius),
		};

		const dhwWithExistingBoiler: DomesticHotWaterHeatSourceData = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c37",
			coldWaterSource: "headerTank",
			isExistingHeatSource: true,
			heatSourceId: existingBoilerSpaceHeating.id,
		};

		const existingBatterySpaceHeating: HeatSourceData = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c38",
			name: "Heat battery",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryPcm",
			chargingSource: "electricity",
			productReference: "100",
			maxFlowTemp: unitValue(7, celsius),
			numberOfUnits: 1,
		};

		const dhwWithExistingBattery: DomesticHotWaterHeatSourceData = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c38",
			coldWaterSource: "headerTank",
			isExistingHeatSource: true,
			heatSourceId: existingBatterySpaceHeating.id,
		};

		it.each([[existingHeatPumpSpaceHeating1, dhwWithExistingHeatPump], [existingBoilerSpaceHeating, dhwWithExistingBoiler], [existingBatterySpaceHeating, dhwWithExistingBattery]])(
			"when existing boiler, heat pump and heat battery has been selected, max flow temp input shows", async (existingHeatSource, dhwWithExistingHeatSource) => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: existingHeatSource }],
						},
					},
					domesticHotWater: {
						heatSources: {
							data: [{ data: dhwWithExistingHeatSource }],
						},
					},
				});

				await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

				expect(screen.getByTestId("maxFlowTemp")).toBeDefined();
			});
	});

	test("Renders HEM default product warning when default product is selected", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: dhwWithNewHeatPump }],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref({
				...product,
				brandName: "HEM Default",
			}),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		expect((await screen.findByTestId("hemDefaultProductWarning"))).toBeDefined();
	});

	describe("PCM heat battery charging", () => {
		const heatBattery: Partial<DomesticHotWaterHeatSourceData> = {
			id: "hot-water-battery",
			name: "Hot water heat battery",
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryPcm",
			productReference: "HEAT_BATTERY_SMALL",
			maxFlowTemp: unitValue(32, celsius),
			numberOfUnits: 1,
			coldWaterSource: "headerTank",
		};

		test("shows electricity and wet heat source charging options", async () => {
			store.$patch({ domesticHotWater: { heatSources: { data: [{ data: heatBattery }] } } });
			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

			const charging = screen.getByTestId("chargingSource");
			const radios = within(charging).getAllByTestId(/^chargingSource_/);
			expect(radios).toHaveLength(2);
			expect((screen.getByTestId<HTMLInputElement>("chargingSource_electricity")).checked).toBe(false);
			expect((screen.getByTestId<HTMLInputElement>("chargingSource_wetHeatSource")).checked).toBe(false);
			expect(screen.queryByTestId("chargingHeatSourceId")).toBeNull();
		});

		test("requires a charging option", async () => {
			store.$patch({ domesticHotWater: { heatSources: { data: [{ data: heatBattery, complete: false }] } } });
			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("chargingSource_error")).toBeDefined();
			expect(store.domesticHotWater.heatSources.data[0]?.complete).not.toBe(true);
		});

		test("wet charging lists previously added boilers and heat pumps", async () => {
			store.$patch({
				spaceHeating: { heatSource: { data: [{ data: existingHeatPumpSpaceHeating1 }, { data: existingHeatPumpSpaceHeating2 }] } },
				domesticHotWater: { heatSources: { data: [{ data: heatBattery }, { data: backupBoiler }] } },
			});
			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));

			const sources = screen.getByTestId("chargingHeatSourceId");
			expect(within(sources).getAllByTestId(/^chargingHeatSourceId_/)).toHaveLength(3);
			expect(screen.getByTestId(`chargingHeatSourceId_${existingHeatPumpSpaceHeating1.id}`).parentElement?.textContent).toContain("Heat pump 1");
			expect(screen.getByTestId(`chargingHeatSourceId_${existingHeatPumpSpaceHeating2.id}`).parentElement?.textContent).toContain("Heat pump 2");
			expect(screen.getByTestId(`chargingHeatSourceId_${backupBoiler.id}`).parentElement?.textContent).toContain("Backup boiler");

			await user.click(screen.getByTestId(`chargingHeatSourceId_${existingHeatPumpSpaceHeating1.id}`));
			expect(store.domesticHotWater.heatSources.data[0]?.data).toMatchObject({
				chargingSource: "wetHeatSource",
				wetHeatSourceId: existingHeatPumpSpaceHeating1.id,
			});

			await user.click(screen.getByTestId("chargingSource_electricity"));
			expect(screen.queryByTestId("chargingHeatSourceId")).toBeNull();
			expect(store.domesticHotWater.heatSources.data[0]?.data).toHaveProperty("chargingSource", "electricity");
			expect(store.domesticHotWater.heatSources.data[0]?.data).not.toHaveProperty("wetHeatSourceId");
		});
		test("wet charging defaults to only source if only one viable heat source exists", async () => {
			store.$patch({
				spaceHeating: { heatSource: { data: [{ data: existingHeatPumpSpaceHeating1 }] } },
				domesticHotWater: { heatSources: { data: [{ data: heatBattery }] } },
			});
			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));

			const sources = screen.getByTestId("chargingHeatSourceId");
			expect(within(sources).getAllByTestId(/^chargingHeatSourceId_/)).toHaveLength(1);
			expect(screen.getByTestId<HTMLInputElement>(`chargingHeatSourceId_${existingHeatPumpSpaceHeating1.id}`).checked).toBe(true);
			await waitFor(() => {
				expect(store.domesticHotWater.heatSources.data[0]?.data).toMatchObject({
					chargingSource: "wetHeatSource",
					wetHeatSourceId: existingHeatPumpSpaceHeating1.id,
				});
			});
			await user.click(screen.getByTestId("saveAndComplete"));
			expect(store.domesticHotWater.heatSources.data[0]?.complete).toBe(true);
		});

		test("wet charging requires a heat source to be selected", async () => {
			store.$patch({
				spaceHeating: { heatSource: { data: [{ data: existingHeatPumpSpaceHeating1 }] } },
				domesticHotWater: { heatSources: { data: [{ data: heatBattery }, { data: backupBoiler }] } },
			});
			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("chargingHeatSourceId_error")).toBeDefined();
			expect(store.domesticHotWater.heatSources.data[0]?.complete).not.toBe(true);
		});
	});
});

describe("Boiler section", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	it("disables input fields when boiler is packaged with a heat pump", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{
						data: {
							name: "Heat Network",
						}, complete: true,
					}],
				},
			},
			domesticHotWater: {
				heatSources: {
					data: [
						{ data: backupBoiler },
					],
				},
			},
		});

		const hybridHeatPumpProduct: Partial<HybridHeatPumpProduct> = {
			id: "1000",
			brandName: "Test",
			modelName: "Hybrid Heat Pump",
			technologyType: "HybridHeatPump",
			boilerProductID: "2000",
		};

		const backupBoilerProduct: Partial<BoilerProduct> = {
			id: "2000",
			brandName: "Test",
			modelName: "Hybrid Heat Pump",
			technologyType: "CombiBoiler",
		};

		mockFetch.mockReturnValueOnce({
			data: ref(hybridHeatPumpProduct),
		}).mockReturnValueOnce({
			data: ref(backupBoilerProduct),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		Object.keys(coldWaterSourceOptions).forEach(option => {
			expect(screen.getByTestId<HTMLInputElement>(`coldWaterSource_${option}`).disabled).toBe(false);
		});

		expect(screen.getByTestId<HTMLInputElement>(`heatSourceId_NEW_HEAT_SOURCE`).disabled).toBe(true);

		Object.keys(heatSourceTypesWithDisplay).forEach(type => {
			expect(screen.getByTestId<HTMLInputElement>(`typeOfHeatSource_${type}`).disabled).toBe(true);
		});

		Object.keys(boilerTypes).forEach(type => {
			expect(screen.getByTestId<HTMLInputElement>(`typeOfBoiler_${type}`).disabled).toBe(true);
		});

		expect(screen.queryByTestId("selectAProductButton")).toBeNull();

		["internal", "external"].forEach(location => {
			expect(screen.getByTestId<HTMLInputElement>(`specifiedLocation_${location}`).disabled).toBe(true);
		});
	});

	describe("boiler energy supply", () => {
		const backupBoilerProduct: Partial<BoilerProduct> = {
			id: "2000",
			brandName: "Test",
			modelName: "Hybrid Heat Pump",
			technologyType: "CombiBoiler",
		};

		beforeEach(async () => {
			mockFetch.mockReturnValueOnce({
				data: ref(backupBoilerProduct),
			});

			store.$patch({
				domesticHotWater: {
					heatSources: {
						data: [
							{
								data: {
									...backupBoiler,
									energySupply: undefined,
								},
							},
						],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "mains_gas", "LPG_bottled"],
						},
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });
		});

		afterEach(() => {
			mockFetch.mockReset();
		});

		it("only displays gaseous energy supplies when packaged with a heat pump", async () => {
			expect(screen.getByTestId("energySupply_mains_gas")).toBeDefined();
			expect(screen.queryByTestId("energySupply_electricity")).toBeNull();
		});

		it("requires energy supply when packaged with a heat pump", async () => {
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(screen.getByTestId("energySupply_error")).toBeDefined();
		});
	});
});

describe("Heat pump section", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	const heatPumpProductWithCylinder: Partial<DisplayProduct> = {
		id: "1001",
		brandName: "Brand",
		technologyType: "AirSourceHeatPump",
		vesselType: "Integral",
	};

	const hotWaterOnlyHeatPumpProductWithFuelType: Partial<HotWaterOnlyHeatPumpProduct> = {
		id: "1001",
		brandName: "Brand",
		technologyType: "HotWaterOnlyHeatPump",
		fuel: "LPG_condition_11F",
	};

	const hybridHeatPumpProductWithFuelType: Partial<HybridHeatPumpProduct> = {
		id: "1000",
		brandName: "Brand",
		technologyType: "HybridHeatPump",
		fuel: "LPG_bottled",
	};

	const heatPumpWithCylinder: Partial<DomesticHotWaterHeatSourceData> = {
		...dhwWithNewHeatPump,
		productReference: heatPumpProductWithCylinder.id,
		packagedWithWaterCylinder: true,
	};

	describe("Existing heat pump", () => {

		test("existing heat pump data reference is saved to store state when form is valid", async () => {
			vi.mocked(uuidv4).mockReturnValue("463c94f6-566c-49b2-af27-57e5c6811111" as unknown as Buffer);

			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: existingHeatPumpSpaceHeating1 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId(`heatSourceId_${existingHeatPumpSpaceHeating1.id}`));
			await user.type(screen.getByTestId("maxFlowTemp"), "40");

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(store.domesticHotWater.heatSources.data[0]?.data).toEqual(expect.objectContaining({
				isExistingHeatSource: true,
				heatSourceId: existingHeatPumpSpaceHeating1.id,
				id: "463c94f6-566c-49b2-af27-57e5c6811111",
			}));
		});

		test("form is prepopulated when existing heat pump data reference exists in state", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: existingHeatPumpSpaceHeating1 }, { data: existingHeatPumpSpaceHeating2 }],
					},
				},
				domesticHotWater: {
					heatSources: {
						data: [{ data: dhwWithExistingHeatPump }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

			expect((await screen.findByTestId(`heatSourceId_${existingHeatPumpSpaceHeating1.id}`)).hasAttribute("checked")).toBe(true);
		});

		test("form is prepopulated when existing heat pump data reference exists in state", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: existingHeatPumpSpaceHeating1 }],
					},
				},
				domesticHotWater: {
					heatSources: {
						data: [{ data: dhwWithExistingHeatPump }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

			expect((await screen.findByTestId(`heatSourceId_${existingHeatPumpSpaceHeating1.id}`)).hasAttribute("checked")).toBe(true);
		});
	});

	describe("New heat pump", () => {

		const populateValidHeatPumpForm = async () => {
			await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
		};

		test("'HeatPumpSection' component displays when type of heat source is heat pump", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await populateValidHeatPumpForm();
			expect(screen.getByTestId("name")).toBeDefined();
			expect(screen.getByTestId("selectHeatPump")).toBeDefined();
		});

		test("select heat pump section only displays when type of heat pump has been selected", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			expect(screen.queryByTestId("selectHeatPump")).toBeNull();

			await populateValidHeatPumpForm();
			expect(screen.getByTestId("selectHeatPump")).not.toBeNull();
		});

		test("the 'Select a product' element navigates user to the products page", async () => {
			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("create") });
			await populateValidHeatPumpForm();

			await user.click(screen.getByTestId("chooseAProductButton"));

			expect(navigateToMock).toHaveBeenCalledWith("/domestic-hot-water/heat-sources/0/heat-pump");

		});

		test("heat pump data is saved to store state when form is valid", async () => {
			vi.mocked(uuidv4).mockReturnValue(dhwWithNewHeatPump.id as unknown as Buffer);

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await populateValidHeatPumpForm();
			await user.click(screen.getByTestId("saveAndComplete"));

			const heatPump = store.domesticHotWater.heatSources.data[0];
			expect(heatPump?.data).toEqual({
				id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
				name: "Heat pump",
				typeOfHeatSource: "heatPump",
				isExistingHeatSource: false,
				heatSourceId: "NEW_HEAT_SOURCE",
			});
		});

		test("form is prepopulated when data exists in state", async () => {
			store.$patch({
				domesticHotWater: {
					heatSources: {
						data: [{ data: dhwWithNewHeatPump }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

			expect((await screen.findByTestId("typeOfHeatSource_heatPump")).hasAttribute("checked")).toBe(true);
			expect((await screen.findByTestId<HTMLInputElement>("name")).value).toBe("Heat pump 1");
			expect((await screen.findByTestId<HTMLInputElement>("maxFlowTemp")).value).toBe("7");
		});

		test("heat pump is updated when data with id exists in store", async () => {
			store.$patch({
				domesticHotWater: {
					heatSources: {
						data: [{ data: dhwWithNewHeatPump }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

			await user.clear(screen.getByTestId("name"));
			await user.type(screen.getByTestId("name"), "Updated heat pump");
			await user.tab();
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.domesticHotWater.heatSources;

			expect(data[0]!.data.id).toBe(dhwWithNewHeatPump.id);
			expect((data[0]!.data as { name: string }).name).toBe("Updated heat pump");
		});

		describe("heat pump default name", () => {
			it("creates a new heat pump with default name", async () => {
				await renderSuspended(HeatSourceForm, {
					route: {
						params: { "heatSource": "create" },
					},
				});

				await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
				await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

				const actualHeatSource = store.domesticHotWater.heatSources.data[0]!;
				expect((actualHeatSource.data as { name: string }).name).toBe("Heat pump");
			});

			//Can change this to add heat pump type to name when heat pump product is selected
			it.skip("adds heat pump type to name when heat pump type is selected", async () => {
				await renderSuspended(HeatSourceForm, {
					route: {
						params: { "heatSource": "create" },
					},
				});

				await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
				await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
				await user.click(screen.getByTestId("typeOfHeatPump_airSource"));

				const actualHeatSource = store.domesticHotWater.heatSources.data[0]!;
				expect((actualHeatSource.data as { name: string }).name).toBe("Air source heat pump");

				await user.click(screen.getByTestId("typeOfHeatPump_booster"));

				expect((actualHeatSource.data as { name: string }).name).toBe("Booster heat pump");
			});
		});

		test("required error messages are displayed when invalid form is submitted", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("selectHeatPump_error")).toBeDefined();
			expect(await screen.findByTestId("maxFlowTemp_error")).toBeDefined();
		});
	});

	it("removes backup boiler packaged with heat pump when heat source is changed from heat pump to another type", async () => {
		const hybridHeatPumpProduct: Partial<HybridHeatPumpProduct> = {
			id: "1000",
			brandName: "Test",
			modelName: "Hybrid Heat Pump",
			technologyType: "HybridHeatPump",
			boilerProductID: "2000",
		};

		const backupBoilerProduct: Partial<BoilerProduct> = {
			id: "2000",
			brandName: "Test",
			modelName: "Hybrid Heat Pump",
			technologyType: "CombiBoiler",
		};

		mockFetch.mockReturnValueOnce({
			data: ref(hybridHeatPumpProduct),
		}).mockReturnValueOnce({
			data: ref(backupBoilerProduct),
		});

		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [
						{ data: backupBoiler },
						{ data: hybridHeatPump },
					],
				},
			},
		});
		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("1") });
		const backUpBolerInStoreBeforeChange = store.domesticHotWater.heatSources.data.find(hs => hs.data.id === backupBoiler.id);
		expect(backUpBolerInStoreBeforeChange).toBeDefined();
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
		await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));
		await user.tab();
		const backUpBolerInStoreAfterChange = store.domesticHotWater.heatSources.data.find(hs => hs.data.id === backupBoiler.id);
		expect(backUpBolerInStoreAfterChange).toBeUndefined();
	});

	test("requires configuration of water cylinder when heat pump comes with water cylinder", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: heatPumpWithCylinder }],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(heatPumpProductWithCylinder),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		expect(screen.getByTestId("waterCylinderConfiguration")).toBeDefined();

		await user.click(screen.getByTestId("saveAndComplete"));

		expect(screen.getByTestId("waterCylinderConfiguration_error")).toBeDefined();
	});

	test("selecting hot water cylinder configuration creates a hot water cylinder", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{
						data: {
							...heatPumpWithCylinder,
							heatExchangerSurfaceAreaDeclared: 1,
						},
					}],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(heatPumpProductWithCylinder),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("waterCylinderConfiguration_hotWaterCylinder"));
		await user.click(screen.getByTestId("saveProgress"));

		const waterStorageData = store.domesticHotWater.waterStorage.data;
		const expectedCylinderData: Partial<WaterStorageData> = {
			name: "Hot water cylinder",
			typeOfWaterStorage: "hotWaterCylinder",
			packagedProductReference: heatPumpProductWithCylinder.id,
			areaOfHeatExchangerInPcdb: true,
			areaOfHeatExchanger: 1,
		};

		expect(waterStorageData.length).toBe(1);
		expect(waterStorageData[0]?.data).toEqual(expect.objectContaining(expectedCylinderData));
	});

	test("selecting pre-heated water cylinder configuration creates a pre-heated water cylinder", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{
						data: {
							...heatPumpWithCylinder,
							heatExchangerSurfaceAreaDeclared: 1,
						},
					}],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(heatPumpProductWithCylinder),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("waterCylinderConfiguration_preheatedWaterCylinder"));
		await user.click(screen.getByTestId("saveProgress"));

		const waterStorageData = store.domesticHotWater.preheatedWaterStorage.data;
		const expectedCylinderData: Partial<PreheatedWaterStorageData> = {
			name: "Preheated water cylinder",
			typeOfWaterStorage: "hotWaterCylinder",
			packagedProductReference: heatPumpProductWithCylinder.id,
			areaOfHeatExchangerInPcdb: true,
			areaOfHeatExchanger: unitValue(1, "metres square"),
		};

		expect(waterStorageData.length).toBe(1);
		expect(waterStorageData[0]?.data).toEqual(expect.objectContaining(expectedCylinderData));
	});

	test.skip("selecting pre-heated water cylinder configuration adds pre-heated cylinder to cold water source options", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: heatPumpWithCylinder }],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(heatPumpProductWithCylinder),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("waterCylinderConfiguration_preheatedWaterCylinder"));

		setTimeout(() => {
			const preheatedWaterCylinder = store.domesticHotWater.preheatedWaterStorage.data[0]?.data;

			expect(screen.findByTestId(`coldWaterSource_${preheatedWaterCylinder?.id}`)).toBeDefined();
		}, 500);
	});

	test("changing heat source clears associated hot water source and cylinder", async () => {
		const cylinderData: Partial<PreheatedWaterStorageData> = {
			name: "Preheated water cylinder",
			typeOfWaterStorage: "hotWaterCylinder",
			packagedProductReference: heatPumpProductWithCylinder.id,
		};

		const heatPumpWithCylinderConfig: Partial<DomesticHotWaterHeatSourceData> = {
			...heatPumpWithCylinder,
			waterCylinderConfiguration: "hotWaterCylinder",
			packageProductIds: [cylinderData.id!],
		};

		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: heatPumpWithCylinderConfig }],
				},
				waterStorage: {
					data: [{ data: cylinderData }],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(heatPumpProductWithCylinder),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
		await user.click(screen.getByTestId("saveProgress"));

		const waterStorageData = store.domesticHotWater.waterStorage.data;

		expect(waterStorageData.length).toBe(0);
	});

	test("shows an error when the selected hot water only heat pump product uses an energy source that has not been added to general details", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: hotWaterOnlyHeatPump }],
				},
			},
			dwellingDetails: {
				generalSpecifications: {
					data: {
						fuelType: ["electricity"],
					},
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(hotWaterOnlyHeatPumpProductWithFuelType),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("saveAndComplete"));

		const error = screen.getByTestId("incompatibleEnergySourceError");
		expect(error).toBeDefined();
		expect(error.textContent).toContain(
			"This product uses LPG (Liquid petroleum gas) - condition 11F which hasn't been added as an energy source for this dwelling.",
		);

		const link = screen.getByRole("link", { name: "General details" });
		expect(link).toBeDefined();
		expect(link.getAttribute("href")).toBe("/dwelling-details/general-details");

		const errorSummary = screen.getByTestId("heatSourceErrorSummary");
		const errorSummaryLink = within(errorSummary).getByRole("link", {
			name: /This product uses LPG \(Liquid petroleum gas\) - condition 11F/,
		});
		expect(errorSummaryLink.getAttribute("href")).toBe("#incompatibleEnergySource");
	});

	test("shows an error when the selected hybrid heat pump product uses an energy source that has not been added to general details", async () => {
		const hybridHeatPump: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
			name: "Hybrid Heat Pump",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "hybridHeatPump",
			productReference: "1002",
		};

		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: hybridHeatPump }],
				},
			},
			dwellingDetails: {
				generalSpecifications: {
					data: {
						fuelType: ["electricity"],
					},
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(hybridHeatPumpProductWithFuelType),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("saveAndComplete"));

		const error = screen.getByTestId("incompatibleEnergySourceError");
		expect(error).toBeDefined();
		expect(error.textContent).toContain(
			"This product uses LPG (Liquid petroleum gas) - bottled which hasn't been added as an energy source for this dwelling.",
		);

		const link = screen.getByRole("link", { name: "General details" });
		expect(link).toBeDefined();
		expect(link.getAttribute("href")).toBe("/dwelling-details/general-details");

		const errorSummary = screen.getByTestId("heatSourceErrorSummary");
		const errorSummaryLink = within(errorSummary).getByRole("link", {
			name: /This product uses LPG \(Liquid petroleum gas\) - bottled/,
		});
		expect(errorSummaryLink.getAttribute("href")).toBe("#incompatibleEnergySource");
	});

	test("shows both validation errors and incompatible energy source error", async () => {
		const hotWaterOnlyHeatPumpWithoutMaxFlowTemp: Partial<NewDomesticHotWaterHeatSourceData> = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
			name: "Heat pump 1",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "hotWaterOnly",
			isExistingHeatSource: false,
			productReference: "HEATPUMP-SMALL",
		};

		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: hotWaterOnlyHeatPumpWithoutMaxFlowTemp }],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(hotWaterOnlyHeatPumpProductWithFuelType),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("saveAndComplete"));

		const errorSummary = await screen.findByTestId("heatSourceErrorSummary");

		expect(errorSummary.textContent).toContain(
			"Maximum flow temperature is required",
		);

		expect(errorSummary.textContent).toContain(
			"This product uses LPG (Liquid petroleum gas) - condition 11F which hasn't been added as an energy source for this dwelling.",
		);
	});

	test("does not show an error when the hot water only heat pump product fuel has been added to general details", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: hotWaterOnlyHeatPump }],
				},
			},
			dwellingDetails: {
				generalSpecifications: {
					data: {
						fuelType: ["electricity", "LPG_condition_11F"],
					},
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(hotWaterOnlyHeatPumpProductWithFuelType),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("saveAndComplete"));

		expect(
			screen.queryByTestId("incompatibleEnergySourceError"),
		).toBeNull();
	});

	test("does not show an error when the hybrid heat pump product fuel has been added to general details", async () => {
		const hybridHeatPump: Partial<DomesticHotWaterHeatSourceData> = {
			isExistingHeatSource: false,
			heatSourceId: "NEW_HEAT_SOURCE",
			id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
			name: "Hybrid Heat Pump",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "hybridHeatPump",
			productReference: "1002",
		};

		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: hybridHeatPump }],
				},
			},
			dwellingDetails: {
				generalSpecifications: {
					data: {
						fuelType: ["electricity", "LPG_bottled"],
					},
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(hybridHeatPumpProductWithFuelType),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("saveAndComplete"));

		expect(
			screen.queryByTestId("incompatibleEnergySourceError"),
		).toBeNull();
	});

	test("does not show an error when the product fuel is electricity", async () => {
		const heatPumpProductWithElectricityFuelType: Partial<HotWaterOnlyHeatPumpProduct> = {
			id: "1001",
			brandName: "Brand",
			technologyType: "HotWaterOnlyHeatPump",
			fuel: "electricity",
		};

		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: hotWaterOnlyHeatPump }],
				},
			},
			dwellingDetails: {
				generalSpecifications: {
					data: {
						fuelType: ["electricity"],
					},
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref(heatPumpProductWithElectricityFuelType),
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.click(screen.getByTestId("saveAndComplete"));

		expect(
			screen.queryByTestId("incompatibleEnergySourceError"),
		).toBeNull();
	});
});

describe("Immersion heater section", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	const populateValidImmersionHeaterForm = async () => {
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		await user.click(screen.getByTestId("typeOfHeatSource_immersionHeater"));
		await user.type(screen.getByTestId("power"), "1");
		await user.tab();
	};

	const immersionHeater1: DomesticHotWaterHeatSourceData = {
		id: "463c94f6-566c-49b2-af27-57e5c111111",
		name: "Immersion heater",
		typeOfHeatSource: "immersionHeater",
		power: 2,
		isExistingHeatSource: false,
		heatSourceId: "NEW_HEAT_SOURCE",
	};

	test("'ImmersionHeaterSection' component displays when type of heat source is immersion heater", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await populateValidImmersionHeaterForm();

		expect(screen.getByTestId("name")).toBeDefined();
		expect(screen.getByTestId("power")).toBeDefined();
	});

	test("immersion heater data is saved to store state when form is valid", async () => {
		vi.mocked(uuidv4).mockReturnValue(immersionHeater1.id as unknown as Buffer);

		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await populateValidImmersionHeaterForm();
		await user.click(screen.getByTestId("saveAndComplete"));

		const immersionHeater = store.domesticHotWater.heatSources.data[0]?.data;
		expect(immersionHeater).toEqual({
			id: "463c94f6-566c-49b2-af27-57e5c111111",
			name: "Immersion heater",
			typeOfHeatSource: "immersionHeater",
			power: 1,
			heatSourceId: "NEW_HEAT_SOURCE",
			isExistingHeatSource: false,
		});
	});

	test("form is prepopulated when data exists in state", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: immersionHeater1 }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		expect((await screen.findByTestId("typeOfHeatSource_immersionHeater")).hasAttribute("checked"));
		expect((await screen.findByTestId<HTMLInputElement>("name")).value).toBe("Immersion heater");
		expect((await screen.findByTestId<HTMLInputElement>("power")).value).toBe("2");
	});

	test("immersion heater is updated when data with id exists in store", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: immersionHeater1 }],
				},
			},
		});


		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.clear(screen.getByTestId("name"));
		await user.type(screen.getByTestId("name"), "Updated immersion heater");
		await user.tab();
		await user.click(screen.getByTestId("saveAndComplete"));

		const immersionHeater = store.domesticHotWater.heatSources.data[0]?.data;

		expect(immersionHeater!.id).toBe(immersionHeater1.id);
		expect((immersionHeater! as { name: string }).name).toBe("Updated immersion heater");
	});

	test("required error messages are displayed when invalid form is submitted", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		await user.click(screen.getByTestId("typeOfHeatSource_immersionHeater"));
		await user.click(screen.getByTestId("saveAndComplete"));

		expect(await screen.findByTestId("power_error")).toBeDefined();
	});
});

describe("Point of use section", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	beforeEach(() => {
		store.$patch({
			dwellingDetails: {
				generalSpecifications: {
					data: { fuelType: ["electricity"] },
				},
			},
		});
	});

	const populateValidPOUForm = async () => {
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		await user.click(screen.getByTestId("typeOfHeatSource_pointOfUse"));
		await user.click(screen.getByTestId("coldWaterSource_headerTank"));

		await user.tab();
	};

	const pointOfUse1: DomesticHotWaterHeatSourceData = {
		id: "463c94f6-566c-49b2-af27-57e5c111111",
		name: "Point of use",
		typeOfHeatSource: "pointOfUse",
		coldWaterSource: "headerTank",
		isExistingHeatSource: false,
		heatSourceId: "NEW_HEAT_SOURCE",

	};

	test("'PointOfUseSection' component displays when type of heat source is Point of use", async () => {

		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});

		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		await user.click(screen.getByTestId("typeOfHeatSource_pointOfUse"));
		await user.click(screen.getByTestId("coldWaterSource_headerTank"));

		expect(screen.getByTestId("name")).toBeDefined();
	});

	test("Point of use data is saved to store state when form is valid", async () => {
		vi.mocked(uuidv4).mockReturnValue(pointOfUse1.id as unknown as Buffer);

		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await populateValidPOUForm();
		await user.click(screen.getByTestId("saveAndComplete"));


		const pointOfUse = store.domesticHotWater.heatSources.data[0]?.data;
		expect(pointOfUse).toEqual({
			id: "463c94f6-566c-49b2-af27-57e5c111111",
			name: "Point of use",
			typeOfHeatSource: "pointOfUse",
			heatSourceId: "NEW_HEAT_SOURCE",
			coldWaterSource: "headerTank",
			isExistingHeatSource: false,
		});
	});

	test("form is prepopulated when data exists in state", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: pointOfUse1 }],
				},
			},
		});

		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		expect((await screen.findByTestId("typeOfHeatSource_pointOfUse")).hasAttribute("checked"));
		expect((await screen.findByTestId<HTMLInputElement>("name")).value).toBe("Point of use");
	});

	test("point of use is updated when data with id exists in store", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [{ data: pointOfUse1 }],
				},
			},
		});


		await renderSuspended(HeatSourceForm, { route: heatSourceRoute("0") });

		await user.clear(screen.getByTestId("name"));
		await user.type(screen.getByTestId("name"), "Updated point of use");
		await user.tab();
		await user.click(screen.getByTestId("saveAndComplete"));

		const pointOfUse = store.domesticHotWater.heatSources.data[0]?.data;

		expect(pointOfUse!.id).toBe(pointOfUse1.id);
		expect((pointOfUse! as { name: string }).name).toBe("Updated point of use");
	});

	test("point of use heat source is disabled when a water storage has been selected", async () => {
		const hotWaterCylinder: EcaasForm<HotWaterCylinderData> = {
			data: {
				name: "Hot water cylinder 1",
				id: "c84528bb-f805-4f1e-95d3-2bd1717deca1",
				typeOfWaterStorage: "hotWaterCylinder",
				storageCylinderVolume: unitValue(5, litre),
				dailyEnergyLoss: 1,
				areaOfHeatExchanger: 1000,
				heaterPosition: 0.8,
				thermostatPosition: 0.5,
				coldWaterSource: "mainsWater",
			},
		};
		store.$patch({
			domesticHotWater: {
				waterStorage: {
					data: [hotWaterCylinder],
				},
			},
		});
		await renderSuspended(HeatSourceForm);
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		expect(screen.getByTestId("typeOfHeatSource_pointOfUse").hasAttribute("disabled")).toBeTruthy();
	});

	test("point of use hint text is displayed when point of use is disabled", async () => {
		const hotWaterCylinder: EcaasForm<HotWaterCylinderData> = {
			data: {
				name: "Hot water cylinder 1",
				id: "c84528bb-f805-4f1e-95d3-2bd1717deca1",
				typeOfWaterStorage: "hotWaterCylinder",
				storageCylinderVolume: unitValue(5, litre),
				dailyEnergyLoss: 1,
				areaOfHeatExchanger: 1000,
				heaterPosition: 0.8,
				thermostatPosition: 0.5,
				coldWaterSource: "mainsWater",
			},
		};
		store.$patch({
			domesticHotWater: {
				waterStorage: {
					data: [hotWaterCylinder],
				},
			},
		});
		await renderSuspended(HeatSourceForm);
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		expect(screen.getByText("Point of use can only be selected when there is no water storage")).toBeTruthy();
	});

	test("if heat source type is not point of use, it is not disabled when water storage has been selected", async () => {
		const hotWaterCylinder: EcaasForm<HotWaterCylinderData> = {
			data: {
				name: "Hot water cylinder 1",
				id: "c84528bb-f805-4f1e-95d3-2bd1717deca1",
				typeOfWaterStorage: "hotWaterCylinder",
				storageCylinderVolume: unitValue(5, litre),
				dailyEnergyLoss: 1,
				areaOfHeatExchanger: 1000,
				heaterPosition: 0.8,
				thermostatPosition: 0.5,
				coldWaterSource: "mainsWater",
			},
		};
		store.$patch({
			domesticHotWater: {
				waterStorage: {
					data: [hotWaterCylinder],
				},
			},
		});
		await renderSuspended(HeatSourceForm);
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));
		expect(screen.getByTestId("typeOfHeatSource_immersionHeater").hasAttribute("disabled")).toBeFalsy();
		expect(screen.getByTestId("typeOfHeatSource_heatPump").hasAttribute("disabled")).toBeFalsy();
	});
});

describe("Heat Networks", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	afterEach(() => {
		store.$reset();
	});

	const communalHeatNetwork: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-57e5c68b5c13",
		name: "Communal Heat Network",
		typeOfHeatNetwork: "communalHeatNetwork",
		subHeatNetworkName: "Sub Communal Heat Network",
	};

	const communalHeatNetworkWithBooster: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-57e5c68b5c20",
		name: "Communal Heat Network with Booster",
		typeOfHeatNetwork: "communalHeatNetwork",
		subHeatNetworkName: "Sub Communal Heat Network with Booster",
		boosterHeatPump: true,
	};

	const sleevedDistrictHeatNetwork: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-57e5c68b5c15",
		name: "Sleeved District Heat Network",
		typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
		subHeatNetworkName: "Sub Sleeved District Heat Network",
	};

	const unsleevedDistrictHeatNetwork: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-57e5c68b5c17",
		name: "Unsleeved District Heat Network",
		typeOfHeatNetwork: "unsleevedDistrictHeatNetwork",
		subHeatNetworkName: "Sub Unsleeved District Heat Network",
	};

	const heatInterfaceUnit: Partial<HeatSourceData> = {
		id: "hiuId",
		name: "Heat Interface Unit",
		typeOfHeatSource: "heatInterfaceUnit",
	};

	test("if the heat network is a communal heat network without a booster heat pump flag, show HIU & add new water heating source options in previously added heat source section", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: communalHeatNetwork }],
					complete: true,
				},
				heatSource: {
					data: [{ data: heatInterfaceUnit }],
				},
			},
		});
		const component = await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});

		const heatSourceRadios = component.container.querySelectorAll("#heatSourceId input[type=radio]");

		expect(screen.getByTestId("heatSourceId_hiuId")).toBeDefined();
		expect(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE")).toBeDefined();
		expect(heatSourceRadios.length).toBe(2);
	});

	test("if the heat network is a communal heat network without a booster heat pump flag, only show HIU as an option in type of heat source", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: communalHeatNetwork }],
					complete: true,
				},
			},
		});
		const component = await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

		expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
		expect(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE")).toBeDefined();
		expect(heatSourceRadios.length).toBe(1);
	});

	test("if the heat network is a sleeved district heat network, only show HIU as an option in type of heat source", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: sleevedDistrictHeatNetwork }],
					complete: true,
				},
			},
		});
		const component = await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

		expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
		expect(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE")).toBeDefined();
		expect(heatSourceRadios.length).toBe(1);
	});

	test("if the heat network is an unsleeved district heat network, only show HIU as an option in type of heat source", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: unsleevedDistrictHeatNetwork }],
					complete: true,
				},
			},
		});
		const component = await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

		expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
		expect(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE")).toBeDefined();
		expect(heatSourceRadios.length).toBe(1);
	});

	test("if heat network is a communal heat network with a booster heat pump flag, only show booster heat pump as an option", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: communalHeatNetworkWithBooster }],
					complete: true,
				},
			},
		});
		const component = await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

		expect(screen.getByTestId("typeOfHeatSource_heatPump")).toBeDefined();
		expect(heatSourceRadios.length).toBe(1);
		expect(screen.getByText("Booster heat pump"));
	});

	test("if a heat network has not been added in space heating, the user shouldn't be able to add a heat interface unit", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});
		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		expect(screen.getByTestId("typeOfHeatSource_heatPump")).toBeDefined();
		expect(screen.getByTestId("typeOfHeatSource_boiler")).toBeDefined();
		expect(screen.getByTestId("typeOfHeatSource_heatBattery")).toBeDefined();
		expect(screen.queryByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeNull();
		expect(screen.getByTestId("typeOfHeatSource_solarThermalSystem")).toBeDefined();
		expect(screen.getByTestId("typeOfHeatSource_immersionHeater")).toBeDefined();
		expect(screen.getByTestId("typeOfHeatSource_pointOfUse")).toBeDefined();
	});

	test("if there is no heat network, type of heat source displays correct hint text", async () => {
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});

		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		expect(screen.getByText("A heat interface unit cannot be added as there is no heat network")).toBeDefined();
	});

	test("if there is a heat network, type of heat source does not display the hiu hint text", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: sleevedDistrictHeatNetwork }],
					complete: true,
				},
			},
		});
		await renderSuspended(HeatSourceForm, {
			route: {
				params: { "heatSource": "create" },
			},
		});

		await user.click(screen.getByTestId("heatSourceId_NEW_HEAT_SOURCE"));

		expect(screen.queryByText("A heat interface unit cannot be added as there is no heat network")).toBeNull();
	});
});