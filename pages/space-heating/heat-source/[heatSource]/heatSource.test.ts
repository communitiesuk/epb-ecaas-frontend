import { mockNuxtImport, renderSuspended } from "@nuxt/test-utils/runtime";
import userEvent from "@testing-library/user-event";
import { screen, within } from "@testing-library/vue";
import { v4 as uuidv4 } from "uuid";
import type { ErrorName } from "~/errors.types";
import type { BoilerProduct, DisplayProduct, HeatBatteryDryCoreProduct, HeatBatteryPcmProduct, HeatPumpProduct, HybridHeatPumpProduct } from "~/pcdb/pcdb.types";
import { celsius } from "~/utils/units/temperature";
import HeatSourceForm from "./index.vue";

// The router only resolves links against full page paths
// so to prevent validation warnings we use full path routes rather than params
const spaceHeatingHeatSourceRoute = (index: string) => `/space-heating/heat-source/${index}`;

vi.mock("uuid");

const { mockFetch, mockClientFetch, navigateToMock } = vi.hoisted(() => ({
	navigateToMock: vi.fn(),
	mockFetch: vi.fn(),
	mockClientFetch: vi.fn(),
}));

describe("heatSource", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	const user = userEvent.setup();

	mockNuxtImport("navigateTo", () => navigateToMock);
	mockNuxtImport("useFetch", () => mockFetch);
	mockNuxtImport("$fetch", () => mockClientFetch);

	afterEach(() => {
		store.$reset();
		mockFetch.mockReset();
		mockClientFetch.mockReset();
		navigateToMock.mockReset();
	});

	const boiler1: HeatSourceData = {
		id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
		name: "Boiler 1",
		typeOfHeatSource: "boiler",
		typeOfBoiler: "combiBoiler",
		productReference: "BOILER_SMALL",
		needsSpecifiedLocation: false,
		maxFlowTemp: unitValue(12, celsius),
	};

	const boosterHeatPump: HeatSourceData = {
		id: "463c94f6-566c-49b2-af27-57e5c68b52222",
		name: "Booster HP",
		typeOfHeatSource: "heatPump",
		typeOfHeatPump: "booster",
		productReference: "HEATPUMP-SMALL",
		maxFlowTemp: unitValue(30, "celsius"),
		associatedHeatNetworkId: "463c94f6-566c-49b2-af27-57e5c68b5c20",
	};

	const communalHeatNetworkWithBooster: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-57e5c68b5c20",
		name: "Communal Heat Network with Booster",
		typeOfHeatNetwork: "communalHeatNetwork",
		subHeatNetworkName: "Sub Communal Heat Network with Booster",
		boosterHeatPump: true,
	};

	describe("heat pump", () => {
		const heatPumpProduct: Partial<DisplayProduct> = {
			id: "1000",
			brandName: "Brand",
			technologyType: "AirSourceHeatPump",
		};

		const heatPumpProductWithCylinder: Partial<DisplayProduct> = {
			id: "1001",
			brandName: "Brand",
			technologyType: "AirSourceHeatPump",
			vesselType: "Integral",
		};

		const heatPumpProductWithFuelType: Partial<HeatPumpProduct> = {
			id: "1001",
			brandName: "Brand",
			technologyType: "AirSourceHeatPump",
			fuel: "LPG_bulk",
		};

		const heatPumpProductWithElectricityFuelType: Partial<HeatPumpProduct> = {
			id: "1002",
			brandName: "Brand",
			technologyType: "AirSourceHeatPump",
			fuel: "electricity",
		};

		beforeEach(() => {
			mockFetch.mockReturnValue({
				data: ref(heatPumpProduct),
			});
		});

		const populateValidHeatPumpForm = async () => {
			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
		};

		const heatPump1: HeatSourceData = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
			name: "Heat pump 1",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "airSource",
			productReference: "HEATPUMP-SMALL",
			maxFlowTemp: unitValue(7, celsius),
		};

		const heatPump2: HeatSourceData = {
			id: "463c94f6-566c-49b2-af27-57e5c68b5c30",
			name: "Heat pump 2",
			typeOfHeatSource: "heatPump",
			typeOfHeatPump: "airSource",
			productReference: "HEATPUMP-LARGE",
			maxFlowTemp: unitValue(30, "celsius"),
		};

		test("'HeatPumpSection' component displays when type of heat source is heat pump", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

			expect(screen.getByTestId("name")).toBeDefined();
			expect(screen.queryByTestId("selectHeatPump")).toBeDefined();
			expect(screen.getByTestId("maxFlowTemp")).toBeDefined();
			expect(screen.getByTestId("hasBufferTank")).toBeDefined();
		});

		test("the 'Select a product' element navigates user to the products page", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
			await user.click(screen.getByTestId("chooseAProductButton"));

			expect(navigateToMock).toHaveBeenCalledWith("/0/heat-pump"); //subject to change
		});

		test("buffer tank inputs only show when 'hasBufferTank' is yes", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
			const inputIds = [
				"bufferTankDailyEnergyLoss",
				"bufferTankVolume",
				"bufferTankPumpFlowRate",
				"bufferTankPumpPower",
			];
			for (const id of inputIds) {
				expect(screen.queryByTestId(id)).toBeNull();
			}

			await user.click(screen.getByTestId("hasBufferTank_no"));
			for (const id of inputIds) {
				expect(screen.queryByTestId(id)).toBeNull();
			}

			await user.click(screen.getByTestId("hasBufferTank_yes"));
			for (const id of inputIds) {
				expect(screen.getByTestId(id)).toBeDefined();
			}

			await user.click(screen.getByTestId("hasBufferTank_no"));
			for (const id of inputIds) {
				expect(screen.queryByTestId(id)).toBeNull();
			}
		});

		test("buffer tank inputs are shown and saved when there is a buffer tank", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.queryByTestId("bufferTankVolume")).toBeNull();
			await user.click(screen.getByTestId("hasBufferTank_yes"));
			await user.type(screen.getByTestId("bufferTankDailyEnergyLoss"), "2.5");
			await user.type(screen.getByTestId("bufferTankVolume"), "100");
			await user.type(screen.getByTestId("bufferTankPumpFlowRate"), "12");
			await user.type(screen.getByTestId("bufferTankPumpPower"), "0.5");
			await user.tab();

			expect(store.spaceHeating.heatSource.data[0]?.data).toMatchObject({
				hasBufferTank: true,
				bufferTankDailyEnergyLoss: unitValue(2.5, "kilowatt-hour"),
				bufferTankVolume: unitValue(100, "litres"),
				bufferTankPumpFlowRate: unitValue(12, "litres per minute"),
				bufferTankPumpPower: unitValue(0.5, "kilowatt"),
			});

			await user.click(screen.getByTestId("hasBufferTank_no"));
			expect(screen.queryByTestId("bufferTankVolume")).toBeNull();
			expect(store.spaceHeating.heatSource.data[0]?.data).toMatchObject({ hasBufferTank: false });
		});

		test("buffer tank inputs are required when there is a buffer tank", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
			await user.click(screen.getByTestId("hasBufferTank_yes"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("bufferTankDailyEnergyLoss_error")).toBeDefined();
			expect(screen.getByTestId("bufferTankVolume_error")).toBeDefined();
			expect(screen.getByTestId("bufferTankPumpFlowRate_error")).toBeDefined();
			expect(screen.getByTestId("bufferTankPumpPower_error")).toBeDefined();
		});

		test("buffer tank inputs reject zero", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
			await user.click(screen.getByTestId("hasBufferTank_yes"));

			const inputIds = [
				"bufferTankDailyEnergyLoss",
				"bufferTankVolume",
				"bufferTankPumpFlowRate",
				"bufferTankPumpPower",
			];

			for (const id of inputIds) {
				await user.clear(screen.getByTestId(id));
				await user.type(screen.getByTestId(id), "0");
			}
			await user.tab();
			await user.click(screen.getByTestId("saveAndComplete"));

			for (const id of inputIds) {
				expect(await screen.findByTestId(`${id}_error`)).toBeDefined();
			}
			expect(navigateToMock).not.toHaveBeenCalled();
		});

		test("buffer tank inputs are prepopulated from unit values", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{
							data: {
								...heatPump1,
								hasBufferTank: true,
								bufferTankDailyEnergyLoss: unitValue(2.5, "kilowatt-hour"),
								bufferTankVolume: unitValue(100, "litres"),
								bufferTankPumpFlowRate: unitValue(12, "litres per minute"),
								bufferTankPumpPower: unitValue(0.5, "kilowatt"),
							},
						}],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.getByTestId<HTMLInputElement>("bufferTankDailyEnergyLoss").value).toBe("2.5");
			expect(screen.getByTestId<HTMLInputElement>("bufferTankVolume").value).toBe("100");
			expect(screen.getByTestId<HTMLInputElement>("bufferTankPumpFlowRate").value).toBe("12");
			expect(screen.getByTestId<HTMLInputElement>("bufferTankPumpPower").value).toBe("0.5");
		});

		test("non-booster heat pump data is saved to store state when form is valid", async () => {
			vi.mocked(uuidv4).mockReturnValue(heatPump1.id as unknown as Buffer);

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await populateValidHeatPumpForm();

			const { data } = store.spaceHeating.heatSource;
			expect(data[0]?.data).toEqual({
				id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
				name: "Heat pump",
				typeOfHeatSource: "heatPump",
			});
		});

		test("booster heat pump data is saved to store state when form is valid", async () => {
			vi.mocked(uuidv4).mockReturnValue(
				boosterHeatPump.id as unknown as Buffer,
			);

			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [
							{
								data: communalHeatNetworkWithBooster,
							},
						],
					},
					heatSource: {
						data: [
							{
								data: boosterHeatPump,
							},
						],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.spaceHeating.heatSource;

			expect(data[0]?.data).toMatchObject({
				id: boosterHeatPump.id,
				name: "Booster HP",
				typeOfHeatSource: "heatPump",
				typeOfHeatPump: "booster",
				associatedHeatNetworkId: communalHeatNetworkWithBooster.id,
			});
		});

		test("form is prepopulated when data exists in state", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect((await screen.findByTestId("typeOfHeatSource_heatPump")).hasAttribute("checked"));
			expect((await screen.findByTestId<HTMLInputElement>("name")).value).toBe("Heat pump 1");
			expect((await screen.findByTestId<HTMLInputElement>("maxFlowTemp")).value).toBe("7");
		});

		test("heat pump is updated when data with id exists in store", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump2 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.clear(screen.getByTestId("name"));
			await user.type(screen.getByTestId("name"), "Updated heat pump");
			await user.tab();
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.spaceHeating.heatSource;

			expect(data[0]!.data.id).toBe(heatPump2.id);
			expect(data[0]!.data.name).toBe("Updated heat pump");
		});

		test("required error messages are displayed when empty form is submitted", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("selectHeatPump_error")).toBeDefined();
		});

		test("energy supply is hidden when heat pump is a booster heat pump", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{ data: communalHeatNetworkWithBooster }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

			expect(screen.queryByTestId("energySupply")).toBeNull();
			expect(screen.getByTestId("associatedHeatNetwork")).toBeDefined();
		});

		test("booster heat pump does not display energy supply options when dwelling has multiple fuels", async () => {
			store.$patch({
				dwellingDetails: {
					generalSpecifications: {
						data: { fuelType: ["electricity", "mains_gas"] },
					},
				},
				spaceHeating: {
					heatNetworks: {
						data: [{ data: communalHeatNetworkWithBooster }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { heatSource: "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

			expect(screen.queryByTestId("energySupply")).toBeNull();
		});

		test("required error message is displayed when energy supply is not selected and form is submitted", async () => {
			store.$patch({
				dwellingDetails: {
					generalSpecifications: {
						data: { fuelType: ["electricity", "mains_gas"] },
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
			await user.click(screen.getByTestId("saveAndComplete"));
		});

		test("automatically selects heat network for booster heat pumps when heat network is available in state", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{ data: communalHeatNetworkWithBooster }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

			expect((await screen.findByTestId<HTMLInputElement>("associatedHeatNetwork_463c94f6-566c-49b2-af27-57e5c68b5c20")).checked).toBe(true);
		});

		test("renders error message when domestic hot water heat source conflict error occurs", async () => {
			const error: ErrorName = "DHW_HEAT_SOURCE_CONFLICT";

			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "0" },
					query: {
						error,
					},
				},
			});

			expect(screen.getByTestId("heatSourceConflictError")).toBeDefined();
		});

		test("shows an error when the selected heat pump product uses an energy source that has not been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1, complete: false }],
						complete: false,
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
				data: ref(heatPumpProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(store.spaceHeating.heatSource.data[0]?.complete).toBe(false);
			expect(store.spaceHeating.heatSource.complete).toBe(false);

			const error = screen.getByTestId("incompatibleEnergySourceError");
			expect(error).toBeDefined();
			expect(error.textContent).toContain(
				"This product uses LPG (Liquid petroleum gas) - bulk which hasn't been added as an energy source for this dwelling.",
			);

			const link = screen.getByRole("link", { name: "General details" });
			expect(link).toBeDefined();
			expect(link.getAttribute("href")).toBe("/dwelling-details/general-details");

			const errorSummary = screen.getByTestId("heatSourceErrorSummary");
			const errorSummaryLink = within(errorSummary).getByRole("link", {
				name: /This product uses LPG \(Liquid petroleum gas\) - bulk/,
			});
			expect(errorSummaryLink.getAttribute("href")).toBe("#incompatibleEnergySource");
		});

		test("shows both validation errors and incompatible energy source error", async () => {
			const heatPumpWithoutMaxFlowTemp: Partial<HeatSourceData> = {
				id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
				name: "Heat pump 1",
				typeOfHeatSource: "heatPump",
				typeOfHeatPump: "airSource",
				productReference: "HEATPUMP-SMALL",
			};

			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPumpWithoutMaxFlowTemp }],
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(heatPumpProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			const errorSummary = await screen.findByTestId("heatSourceErrorSummary");

			expect(errorSummary.textContent).toContain(
				"Maximum flow temperature is required",
			);

			expect(errorSummary.textContent).toContain(
				"This product uses LPG (Liquid petroleum gas) - bulk which hasn't been added as an energy source for this dwelling.",
			);
		});

		test("does not show an error when the heat pump product fuel has been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "LPG_bulk"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(heatPumpProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(
				screen.queryByTestId("incompatibleEnergySourceError"),
			).toBeNull();
		});

		test("does not show an error when the heat pump product fuel is electricity", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "mains_gas"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(heatPumpProductWithElectricityFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(
				screen.queryByTestId("incompatibleEnergySourceError"),
			).toBeNull();
		});

		describe("heat pump default name", () => {
			it("creates a new heat pump with default name", async () => {
				await renderSuspended(HeatSourceForm, {
					route: {
						params: { "heatSource": "create" },
					},
				});

				await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

				const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
				expect(actualHeatSource.data.name).toBe("Heat pump");
			});

			//Can change this to add heat pump type to name when a heat pump product is selected
			it.skip("adds heat pump type to name when heat pump type is selected", async () => {
				await renderSuspended(HeatSourceForm, {
					route: {
						params: { "heatSource": "create" },
					},
				});
				await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
				await user.click(screen.getByTestId("typeOfHeatPump_airSource"));

				const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
				expect(actualHeatSource.data.name).toBe("Air source heat pump");
			});
		});

		describe("when heat source type is updated", () => {
			const heatPumpProduct: Partial<DisplayProduct> = {
				id: "1000",
				brandName: "Brand",
				technologyType: "AirSourceHeatPump",
			};

			beforeEach(() => {
				mockFetch.mockReturnValue({
					data: ref(heatPumpProduct),
				});
			});

			test("stored item data is cleared except id, name and type of heat source", async () => {

				const heatPump: HeatSourceData = {
					id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
					name: "Heat pump 1",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "airSource",
					productReference: "HEATPUMP-SMALL",
					maxFlowTemp: unitValue(30, "celsius"),
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPump }],
						},
					},
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				await user.click(screen.getByTestId("typeOfHeatSource_boiler"));

				const { data } = store.spaceHeating.heatSource;
				const heatSourceItem = data[0]!.data;
				expect(heatSourceItem).toEqual({
					id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
					name: "Boiler",
					typeOfHeatSource: "boiler",
				});
			});
			it("removes packaged boiler when new none packeged boiler is selected", async () => {
				const backupBoiler: HeatSourceData = {
					id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b",
					name: "Backup boiler",
					typeOfHeatSource: "boiler",
					typeOfBoiler: "combiBoiler",
					productReference: "BOILER_MEDIUM",
					needsSpecifiedLocation: true,
					packagedProductReference: "1000",
					maxFlowTemp: unitValue(32, celsius),
					energySupply: "mains_gas",
				};
				const heatPump: HeatSourceData = {
					id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
					name: "Heat pump",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "airSource",
					productReference: "HEATPUMP-SMALL",
					maxFlowTemp: unitValue(7, celsius),
					packageProductIds: ["1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b"],
				};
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
					spaceHeating: {
						heatSource: {
							data: [
								{ data: heatPump },
								{ data: backupBoiler },
							],
						},
					},
				});
				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
				const backupBoilerInStoreBeforeChange = store.spaceHeating.heatSource.data.find(hs => hs.data.id === backupBoiler.id);
				expect(backupBoilerInStoreBeforeChange).toBeDefined();

				// Simulate selecting a different (non-hybrid) product from the products page
				const newProduct: Partial<DisplayProduct> = {
					id: "NEW-PRODUCT-ID",
					technologyType: "AirSourceHeatPump",
				};
				const { selectHeatSourceProduct } = useSelectHeatSourceProduct([], "heatPump");
				await selectHeatSourceProduct(
					newProduct as DisplayProduct,
					(state) => state.spaceHeating.heatSource.data as EcaasForm<HeatSourceData>[],
					0,
				);

				const backupBoilerInStoreAfterChange = store.spaceHeating.heatSource.data.find(hs => hs.data.id === backupBoiler.id);
				expect(backupBoilerInStoreAfterChange).toBeUndefined();
				const heatPumpAfterChange = store.spaceHeating.heatSource.data[0]!.data as Extract<HeatSourceData, { typeOfHeatSource: "heatPump" }>;
				expect(heatPumpAfterChange.packageProductIds).toEqual([]);
				expect(heatPumpAfterChange.productReference).toBe("NEW-PRODUCT-ID");

			});

			it("removes packaged mechanical ventilation when a different non-packaged heat pump is selected", async () => {
				const packagedMechanicalVentilationId = "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8c";
				const heatPump: HeatSourceData = {
					id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
					name: "Heat pump",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "airSource",
					productReference: "HEATPUMP-SMALL",
					maxFlowTemp: unitValue(7, celsius),
					packageProductIds: [packagedMechanicalVentilationId],
				};

				const packagedMechanicalVentilation: Partial<MechanicalVentilationData> = {
					id: packagedMechanicalVentilationId,
					name: "Packaged MEV",
					productReference: "HEATPUMP-SMALL",
					typeOfMechanicalVentilationOptions: "Centralised continuous MEV",
					packagedProductReference: "HEATPUMP-SMALL",
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPump }],
						},
					},
					infiltrationAndVentilation: {
						mechanicalVentilation: {
							data: [{ data: packagedMechanicalVentilation as MechanicalVentilationData }],
						},
					},
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				const packagedMechVentBeforeChange = store.infiltrationAndVentilation.mechanicalVentilation.data.find(item => item.data.id === packagedMechanicalVentilationId);
				expect(packagedMechVentBeforeChange).toBeDefined();

				const newProduct: Partial<DisplayProduct> = {
					id: "NEW-PRODUCT-ID",
					technologyType: "AirSourceHeatPump",
				};
				const { selectHeatSourceProduct } = useSelectHeatSourceProduct([], "heatPump");
				await selectHeatSourceProduct(
					newProduct as DisplayProduct,
					(state) => state.spaceHeating.heatSource.data as EcaasForm<HeatSourceData>[],
					0,
				);

				const packagedMechVentAfterChange = store.infiltrationAndVentilation.mechanicalVentilation.data.find(item => item.data.id === packagedMechanicalVentilationId);
				expect(packagedMechVentAfterChange).toBeUndefined();
				const heatPumpAfterChange = store.spaceHeating.heatSource.data[0]!.data as Extract<HeatSourceData, { typeOfHeatSource: "heatPump" }>;
				expect(heatPumpAfterChange.packageProductIds).toEqual([]);
				expect(heatPumpAfterChange.productReference).toBe("NEW-PRODUCT-ID");
			});

			it("removes packaged water storage when a different non-packaged heat pump is selected", async () => {
				const packagedWaterStorageId = "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8d";
				const heatPump: HeatSourceData = {
					id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
					name: "Heat pump",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "airSource",
					productReference: "HEATPUMP-SMALL",
					maxFlowTemp: unitValue(7, celsius),
					packageProductIds: [packagedWaterStorageId],
				};

				const packagedWaterStorage: Partial<WaterStorageData> = {
					id: packagedWaterStorageId,
					name: "Packaged hot water cylinder",
					typeOfWaterStorage: "hotWaterCylinder",
					packagedProductReference: "HEATPUMP-SMALL",
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPump }],
						},
					},
					domesticHotWater: {
						waterStorage: {
							data: [{ data: packagedWaterStorage as WaterStorageData }],
						},
					},
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				const packagedWaterStorageBeforeChange = store.domesticHotWater.waterStorage.data.find(item => item.data.id === packagedWaterStorageId);
				expect(packagedWaterStorageBeforeChange).toBeDefined();

				const newProduct: Partial<DisplayProduct> = {
					id: "NEW-PRODUCT-ID",
					technologyType: "AirSourceHeatPump",
				};
				const { selectHeatSourceProduct } = useSelectHeatSourceProduct([], "heatPump");
				await selectHeatSourceProduct(
					newProduct as DisplayProduct,
					(state) => state.spaceHeating.heatSource.data as EcaasForm<HeatSourceData>[],
					0,
				);

				const packagedWaterStorageAfterChange = store.domesticHotWater.waterStorage.data.find(item => item.data.id === packagedWaterStorageId);
				expect(packagedWaterStorageAfterChange).toBeUndefined();
				const heatPumpAfterChange = store.spaceHeating.heatSource.data[0]!.data as Extract<HeatSourceData, { typeOfHeatSource: "heatPump" }>;
				expect(heatPumpAfterChange.packageProductIds).toEqual([]);
				expect(heatPumpAfterChange.productReference).toBe("NEW-PRODUCT-ID");
			});
		});

		describe("pcdb product", () => {
			const heatBatteryProduct: Partial<DisplayProduct> = {
				id: "1000",
				brandName: "Brand",
				technologyType: "HeatBatteryPCM",
			};

			const heatPumpProduct: Partial<DisplayProduct> = {
				id: "1000",
				brandName: "Brand",
				modelName: "Model",
				technologyType: "AirSourceHeatPump",
			};

			const heatBattery: HeatSourceData = {
				id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
				name: "Heat battery 1",
				typeOfHeatSource: "heatBattery",
				typeOfHeatBattery: "heatBatteryPcm",
				chargingSource: "electricity",
				productReference: "HEATBATTERY-SMALL",
				maxFlowTemp: unitValue(32, celsius),
				numberOfUnits: 1,
			};

			const heatPump: HeatSourceData = {
				id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
				name: "Heat pump 1",
				typeOfHeatSource: "heatPump",
				typeOfHeatPump: "airSource",
				productReference: "HEATPUMP-SMALL",
				maxFlowTemp: unitValue(7, celsius),
			};

			test("product reference is cleared when heat source subtype changes", async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatBattery }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatBatteryProduct),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryDryCore"));

				const { data } = store.spaceHeating.heatSource;
				const heatSourceItem = data[0]!.data;

				if ("productReference" in heatSourceItem) {
					expect(heatSourceItem.productReference).toBe("");
				}
			});

			test("product data is displayed when a PCDB product is selected which is not a heat network", async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatBattery }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatBatteryProduct),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				expect(await screen.findByTestId("pcdbProductData")).toBeDefined();
			});

			test("'Packaged products' displays 'None' when heat pump product is not packaged with another", async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPump }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProduct),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				expect((await screen.findByTestId("productData_packagedProducts")).innerText).toBe("None");
			});

			test("'Packaged products' displayed 'Comes with boiler' when heat pump product comes packaged with a boiler", async () => {
				const hybridHeatPump: Partial<HeatSourceData> = {
					...heatPump,
					typeOfHeatPump: "hybridHeatPump",
					packageProductIds: [boiler1.id],
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: hybridHeatPump }, { data: boiler1 }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProduct),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				expect((await screen.findByTestId("productData_packagedProducts")).innerText).toBe("Comes with boiler");
			});

			test("'Packaged products' displays 'Comes with water cylinder' when heat pump product comes packaged with a water cylinder", async () => {
				const waterCylinder: Partial<WaterStorageData> = {
					id: "289bb9c5-6c50-486f-8634-bc89ecfd64a7",
					name: "Hot water cylinder",
					typeOfWaterStorage: "hotWaterCylinder",
				};

				const heatPumpWithCylinder: Partial<HeatSourceData> = {
					...heatPump,
					packageProductIds: [waterCylinder.id!],
					packagedWithWaterCylinder: true,
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithCylinder }],
						},
					},
					domesticHotWater: {
						waterStorage: {
							data: [{ data: waterCylinder }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProduct),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				expect((await screen.findByTestId("productData_packagedProducts")).innerText).toBe("Comes with water cylinder");
			});

			test("requires configuration of water cylinder when heat pump comes with water cylinder", async () => {
				const heatPumpWithCylinder: Partial<HeatSourceData> = {
					...heatPump,
					packagedWithWaterCylinder: true,
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithCylinder }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProductWithCylinder),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				expect(screen.getByTestId("waterCylinderConfiguration")).toBeDefined();

				await user.click(screen.getByTestId("saveAndComplete"));

				expect(screen.getByTestId("waterCylinderConfiguration_error")).toBeDefined();
			});

			test("selecting hot water cylinder configuration creates a hot water cylinder", async () => {
				const heatPumpWithCylinder: Partial<HeatSourceData> = {
					...heatPump,
					productReference: heatPumpProductWithCylinder.id,
					packagedWithWaterCylinder: true,
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithCylinder }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProductWithCylinder),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				await user.click(screen.getByTestId("waterCylinderConfiguration_hotWaterCylinder"));
				await user.click(screen.getByTestId("saveProgress"));

				const hotWaterHeatSources = store.domesticHotWater.heatSources.data;
				const expectedHotWaterHeatPump: Partial<DomesticHotWaterHeatSourceData> = {
					isExistingHeatSource: true,
					heatSourceId: heatPumpWithCylinder.id,
				};

				const waterStorageData = store.domesticHotWater.waterStorage.data;
				const expectedCylinderData: Partial<WaterStorageData> = {
					name: "Hot water cylinder",
					typeOfWaterStorage: "hotWaterCylinder",
					packagedProductReference: heatPumpProductWithCylinder.id,
				};

				expect(hotWaterHeatSources.length).toBe(1);
				expect(hotWaterHeatSources[0]?.data).toEqual(expect.objectContaining(expectedHotWaterHeatPump));

				expect(waterStorageData.length).toBe(1);
				expect(waterStorageData[0]?.data).toEqual(expect.objectContaining(expectedCylinderData));
			});

			test("selecting pre-heated water cylinder configuration creates a pre-heated water cylinder", async () => {
				const heatPumpWithCylinder: Partial<HeatSourceData> = {
					...heatPump,
					productReference: heatPumpProductWithCylinder.id,
					packagedWithWaterCylinder: true,
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithCylinder }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProductWithCylinder),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				await user.click(screen.getByTestId("waterCylinderConfiguration_preheatedWaterCylinder"));
				await user.click(screen.getByTestId("saveProgress"));

				const hotWaterHeatSources = store.domesticHotWater.heatSources.data;
				const expectedHotWaterHeatPump: Partial<DomesticHotWaterHeatSourceData> = {
					isExistingHeatSource: true,
					heatSourceId: heatPumpWithCylinder.id,
				};

				const waterStorageData = store.domesticHotWater.preheatedWaterStorage.data;
				const expectedCylinderData: Partial<PreheatedWaterStorageData> = {
					name: "Preheated water cylinder",
					typeOfWaterStorage: "hotWaterCylinder",
					packagedProductReference: heatPumpProductWithCylinder.id,
				};

				expect(hotWaterHeatSources.length).toBe(1);
				expect(hotWaterHeatSources[0]?.data).toEqual(expect.objectContaining(expectedHotWaterHeatPump));

				expect(waterStorageData.length).toBe(1);
				expect(waterStorageData[0]?.data).toEqual(expect.objectContaining(expectedCylinderData));
			});

			test("changing heat source clears associated hot water source and cylinder", async () => {
				const cylinderData: Partial<PreheatedWaterStorageData> = {
					name: "Preheated water cylinder",
					typeOfWaterStorage: "hotWaterCylinder",
					packagedProductReference: heatPumpProductWithCylinder.id,
				};

				const heatPumpWithCylinder: Partial<HeatSourceData> = {
					...heatPump,
					productReference: heatPumpProductWithCylinder.id,
					packagedWithWaterCylinder: true,
					waterCylinderConfiguration: "hotWaterCylinder",
					packageProductIds: [cylinderData.id!],
				};

				const dhwWithExistingHeatPump: DomesticHotWaterHeatSourceData = {
					id: "463c94f6-566c-49b2-af27-57e5c68b5c62",
					coldWaterSource: "headerTank",
					isExistingHeatSource: true,
					heatSourceId: heatPumpWithCylinder.id!,
				};

				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPumpWithCylinder }],
						},
					},
					domesticHotWater: {
						heatSources: {
							data: [{ data: dhwWithExistingHeatPump }],
						},
						waterStorage: {
							data: [{ data: cylinderData }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref(heatPumpProductWithCylinder),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
				await user.click(screen.getByTestId("saveProgress"));

				const hotWaterHeatSources = store.domesticHotWater.heatSources.data;
				const waterStorageData = store.domesticHotWater.waterStorage.data;

				expect(hotWaterHeatSources.length).toBe(0);
				expect(waterStorageData.length).toBe(0);
			});
			test("changes to in progress when associated heat source PCDB selection changes", async () => {
				const wetDistributionSystem: HeatEmittingData = {
					id: "1234",
					name: "Wet Distribution System 1",
					typeOfHeatEmitter: "wetDistributionSystem",
					heatSource: "heat-pump-id",
					ecoDesignControllerClass: "1",
					designFlowTemp: 55,
					designTempDiffAcrossEmitters: 10,
					hasVariableFlowRate: false,
					designFlowRate: 100,
					percentageRecirculated: 20,
					emitters: [],
				};
				const originalHeapPump: Partial<HeatSourceData> = {
					id: "heat-pump-id",
					productReference: "some-product-reference",
					typeOfHeatSource: "heatPump",
				};
				store.$patch({
					spaceHeating: {
						heatEmitters: {
							data: [{
								data: wetDistributionSystem,
								complete: true,
							}],
							complete: true,
						},
						heatSource: {
							data: [
								{ data: originalHeapPump },
							],
						},
					},
				});
				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
				const newProduct: Partial<DisplayProduct> = {
					id: "NEW-PRODUCT-ID",
					technologyType: "AirSourceHeatPump",
				};
				const { selectHeatSourceProduct } = useSelectHeatSourceProduct([], "heatPump");
				await selectHeatSourceProduct(
					newProduct as DisplayProduct,
					(state) => state.spaceHeating.heatSource.data as EcaasForm<HeatSourceData>[],
					0,
				);
				expect(store.spaceHeating.heatEmitters.data[0]!.complete).toBe(false);
				expect(store.spaceHeating.heatEmitters.complete).toBe(false);
			});
			test("removes assiated heatpump if selected heatpump changes to air to air", async () => {

				const wetDistributionSystem: HeatEmittingData = {
					id: "1234",
					name: "Wet Distribution System 1",
					typeOfHeatEmitter: "wetDistributionSystem",
					heatSource: "heat-pump-id",
					ecoDesignControllerClass: "1",
					designFlowTemp: 55,
					designTempDiffAcrossEmitters: 10,
					hasVariableFlowRate: false,
					designFlowRate: 100,
					percentageRecirculated: 20,
					emitters: [],
				};
				const originalHeapPump: Partial<HeatSourceData> = {
					id: "heat-pump-id",
					productReference: "some-product-reference",
					typeOfHeatSource: "heatPump",
					typeOfHeatPump: "airSource",
					sinkType: "Air",
				};
				store.$patch({
					spaceHeating: {
						heatEmitters: {
							data: [{
								data: wetDistributionSystem,
								complete: true,
							}],
							complete: true,
						},
						heatSource: {
							data: [
								{ data: originalHeapPump },
							],
						},
					},
				});
				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
				const newProduct: Partial<DisplayProduct> = {
					displayProduct: true,
					id: "NEW-PRODUCT-ID",
					technologyType: "AirSourceHeatPump",
				};
				mockClientFetch.mockResolvedValue({
					id: newProduct.id,
					technologyType: newProduct.technologyType,
					sinkType: "Air",
				});
				const { selectHeatSourceProduct } = useSelectHeatSourceProduct([], "heatPump");
				await selectHeatSourceProduct(
					newProduct as DisplayProduct,
					(state) => state.spaceHeating.heatSource.data as EcaasForm<HeatSourceData>[],
					0,
				);
				const emitterData = store.spaceHeating.heatEmitters.data[0]?.data;
				expect(emitterData && "heatSource" in emitterData ? emitterData.heatSource : undefined).toBe("");
			});
			test("Renders HEM default product warning when default product is selected", async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatPump }],
						},
					},
				});

				mockFetch.mockReturnValue({
					data: ref({
						...heatPumpProduct,
						brandName: "HEM Default",
					}),
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				expect((await screen.findByTestId("hemDefaultProductWarning"))).toBeDefined();
			});
		});

		test("error summary is displayed when an invalid form in submitted", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("heatSourceErrorSummary")).toBeDefined();
		});

		test("error summary is removed from display when type of heat source is updated", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(screen.queryByTestId("heatSourceErrorSummary")).not.toBeNull();

			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			expect(screen.queryByTestId("heatSourceErrorSummary")).toBeNull();
		});

		it("navigates to space heating on clicking Save progress", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

			expect(screen.getByTestId("saveProgress").getAttribute("href")).toBe("/space-heating");
		});

		it("navigates to space heating when valid form is completed", async () => {
			const heatPumpProduct: Partial<DisplayProduct> = {
				id: "1000",
				brandName: "Brand",
				technologyType: "AirSourceHeatPump",
			};

			mockFetch.mockReturnValue({
				data: ref(heatPumpProduct),
			});

			const heatPump: HeatSourceData = {
				id: "463c94f6-566c-49b2-af27-57e5c68b5c11",
				name: "Heat pump 1",
				typeOfHeatSource: "heatPump",
				typeOfHeatPump: "airSource",
				productReference: "HEATPUMP-SMALL",
				maxFlowTemp: unitValue(30, "celsius"),
				hasBufferTank: false,
			};

			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatPump }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(navigateToMock).toHaveBeenCalledWith("/space-heating");
		});

		describe("partially saving data", () => {
			const heatPumpProduct: Partial<DisplayProduct> = {
				id: "1000",
				brandName: "Brand",
				technologyType: "AirSourceHeatPump",
			};

			beforeEach(() => {
				mockFetch.mockReturnValue({
					data: ref(heatPumpProduct),
				});
			});

			const heatBattery1: HeatSourceData = {
				id: "463c94f6-566c-49b2-af27-57e5c68b5c55",
				name: "Heat battery 1",
				typeOfHeatSource: "heatBattery",
				typeOfHeatBattery: "heatBatteryDryCore",
				productReference: "HEATBATTERY-DRY-CORE",
				numberOfUnits: 2,
				maxFlowTemp: unitValue(30, "celsius"),
			};

			const heatBattery2: HeatSourceData = {
				id: "463c94f6-566c-49b2-af27-57e5c68b5c88",
				name: "Heat battery 2",
				typeOfHeatSource: "heatBattery",
				typeOfHeatBattery: "heatBatteryPcm",
				chargingSource: "electricity",
				productReference: "HEATBATTERY-PCM",
				numberOfUnits: 4,
				maxFlowTemp: unitValue(30, "celsius"),
			};

			it("saves updated form data to store automatically", async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatBattery1 }, { data: boosterHeatPump }],
						},
					},
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

				await user.click(screen.getByTestId("typeOfHeatSource_heatPump"));

				const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
				expect(actualHeatSource.data.typeOfHeatSource).toBe("heatPump");
				expect(actualHeatSource.data.name).toBe("Heat pump");
			});

			it("saves updated form data to correct store object automatically", async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{ data: heatBattery1 }, { data: heatBattery2 }],
						},
					},
				});

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("1") });

				await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
				await user.tab();

				const actualHeatSource = store.spaceHeating.heatSource.data[1]!;
				expect(actualHeatSource.data.name).toBe("Heat battery 2");
				expect(actualHeatSource.data.typeOfHeatSource).toBe("heatBattery");
			});
		});
	});

	describe("heat networks", () => {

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

		test("if heat network is a communal heat network without a booster heat pump flag, only show HIU as an option", async () => {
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

			const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

			expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
			expect(heatSourceRadios.length).toBe(1);
		});

		test("if heat network is a sleeved district heat network, only show HIU as an option", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{ data: sleevedDistrictHeatNetwork }],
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

			const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

			expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
			expect(heatSourceRadios.length).toBe(1);
		});

		test("if heat network is a unsleeved district heat network, only show HIU as an option", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{ data: unsleevedDistrictHeatNetwork }],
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

			const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

			expect(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeDefined();
			expect(heatSourceRadios.length).toBe(1);
		});

		test("if heat network is a communal heat network with a booster heat pump flag, only show booster heat pump as an option", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{ data: communalHeatNetworkWithBooster }],
						complete: true,
					},
					heatSource: {
						data: [{ data: boosterHeatPump }],
					},
				},
			});
			const component = await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			const heatSourceRadios = component.container.querySelectorAll("#typeOfHeatSource input[type=radio]");

			expect(screen.getByTestId("typeOfHeatSource_heatPump")).toBeDefined();
			expect(heatSourceRadios.length).toBe(1);
			expect(screen.findByLabelText("Booster heat pump"));
		});

		test("if a heat network has not been added, the user shouldn't be able to add a heat interface unit", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			expect(screen.getByTestId("typeOfHeatSource_heatPump")).toBeDefined();
			expect(screen.getByTestId("typeOfHeatSource_boiler")).toBeDefined();
			expect(screen.getByTestId("typeOfHeatSource_heatBattery")).toBeDefined();
			expect(screen.queryByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeNull();
		});

		test("if there is no heat network, type of heat source displays correct hint text", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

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

			expect(screen.queryByText("A heat interface unit cannot be added as there is no heat network")).toBeNull();
		});
	});

	describe("boiler", () => {
		const boilerProduct: Partial<DisplayProduct> = {
			id: "1000",
			brandName: "Brand",
			technologyType: "CombiBoiler",
			boilerLocation: "unknown",
		};

		const boilerProductWithFuelType: Partial<BoilerProduct> = {
			id: "1002",
			brandName: "Boiler",
			technologyType: "CombiBoiler",
			fuel: "LPG_bulk",
		};

		const boilerProductWithElectricityFuelType: Partial<BoilerProduct> = {
			id: "1003",
			brandName: "Boiler",
			technologyType: "CombiBoiler",
			fuel: "electricity",
		};

		const boilerProductWithMainsGasFuelType: Partial<BoilerProduct> = {
			id: "1004",
			brandName: "Boiler",
			technologyType: "CombiBoiler",
			fuel: "mains_gas",
		};

		beforeEach(() => {
			mockFetch.mockReturnValue({
				data: ref(boilerProduct),
			});
		});

		const populateValidBoilerForm = async () => {
			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));
		};

		const boiler2: HeatSourceData = {
			id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b",
			name: "Boiler 2",
			typeOfHeatSource: "boiler",
			typeOfBoiler: "combiBoiler",
			productReference: "BOILER_MEDIUM",
			needsSpecifiedLocation: true,
			specifiedLocation: "external",
			maxFlowTemp: unitValue(2, celsius),
		};

		test("'BoilerSection' component displays when type of heat source is boiler", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));
			expect(screen.getByTestId("name")).toBeDefined();
			expect(screen.getByTestId("typeOfBoiler")).toBeDefined();
			expect(screen.queryByTestId("productReference")).toBeDefined();
		});

		test("the 'Select a product' element navigates user to the products page", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));
			await user.click(screen.getByTestId("chooseAProductButton"));

			expect(navigateToMock).toHaveBeenCalledWith("/space-heating/heat-source/0/combi-boiler");
		});

		test("boiler data is saved to store state when form is valid", async () => {
			vi.mocked(uuidv4).mockReturnValue(boiler1.id as unknown as Buffer);

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await populateValidBoilerForm();

			const { data } = store.spaceHeating.heatSource;
			expect(data[0]?.data).toEqual({
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
				name: "Combi boiler",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "combiBoiler",
			});
		});

		test("form is prepopulated when data exists in state", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect((await screen.findByTestId("typeOfHeatSource_boiler")).hasAttribute("checked"));
			expect((await screen.findByTestId<HTMLInputElement>("name")).value).toBe("Boiler 1");
			expect((await screen.findByTestId("typeOfBoiler_combiBoiler")).hasAttribute("checked"));
		});

		test("boiler is updated when data with id exists in store", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }, { data: boiler2 }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("1") });

			await user.clear(screen.getByTestId("name"));
			await user.type(screen.getByTestId("name"), "Updated boiler");
			await user.tab();
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.spaceHeating.heatSource;

			expect(data[1]!.data.id).toBe(boiler2.id);
			expect(data[1]!.data.name).toBe("Updated boiler");
		});

		test("required error messages are displayed when empty form is submitted", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));

			await user.click(screen.getByTestId("saveAndComplete"));

			expect((await screen.findByTestId("productReference_error"))).toBeDefined();
		});

		test("disables input fields when boiler is packaged with a heat pump", async () => {
			const backupBoiler: HeatSourceData = {
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b",
				name: "Backup boiler",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "combiBoiler",
				productReference: "BOILER_MEDIUM",
				needsSpecifiedLocation: true,
				packagedProductReference: "1000",
				maxFlowTemp: unitValue(32, celsius),
				energySupply: "mains_gas",
			};

			store.$patch({
				spaceHeating: {
					heatSource: {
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

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			["heatPump", "boiler", "heatBattery"].forEach(type => {
				expect(
					screen.getByTestId<HTMLInputElement>(`typeOfHeatSource_${type}`).disabled,
				).toBe(true);
			});

			expect(screen.queryByTestId("typeOfHeatSource_heatInterfaceUnit")).toBeNull();

			Object.keys(boilerTypes).forEach(type => {
				expect(screen.getByTestId<HTMLInputElement>(`typeOfBoiler_${type}`).disabled).toBe(true);
			});

			expect(screen.queryByTestId("selectAProductButton")).toBeNull();

			["internal", "external"].forEach(location => {
				expect(screen.getByTestId<HTMLInputElement>(`specifiedLocation_${location}`).disabled).toBe(true);
			});
		});

		it("creates a new boiler with default name", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
			expect(actualHeatSource.data.name).toBe("Boiler");
		});

		it("adds boiler type to name when boiler type is selected", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));
			await user.tab();

			const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
			expect(actualHeatSource.data.name).toBe("Combi boiler");
		});

		it("removes backup boiler packaged with heat pump when heat source is changed from heat pump to another type", async () => {
			const backupBoiler: HeatSourceData = {
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b",
				name: "Backup boiler",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "combiBoiler",
				productReference: "BOILER_MEDIUM",
				needsSpecifiedLocation: true,
				packagedProductReference: "1000",
				maxFlowTemp: unitValue(32, celsius),
				energySupply: "mains_gas",
			};
			const heatPump: HeatSourceData = {
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
				name: "Heat pump",
				typeOfHeatSource: "heatPump",
				typeOfHeatPump: "airSource",
				productReference: "HEATPUMP-SMALL",
				maxFlowTemp: unitValue(7, celsius),
				packageProductIds: ["1b73e247-57c5-26b8-1tbd-83tdkc8c3r8b"],
			};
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
				spaceHeating: {
					heatSource: {
						data: [
							{ data: backupBoiler },
							{ data: heatPump },
						],
					},
				},
			});
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("1") });
			const backUpBolerInStoreBeforeChange = store.spaceHeating.heatSource.data.find(hs => hs.data.id === backupBoiler.id);
			expect(backUpBolerInStoreBeforeChange).toBeDefined();
			await user.click(screen.getByTestId("typeOfHeatSource_boiler"));
			await user.click(screen.getByTestId("typeOfBoiler_combiBoiler"));
			await user.tab();
			const backUpBolerInStoreAfterChange = store.spaceHeating.heatSource.data.find(hs => hs.data.id === backupBoiler.id);
			expect(backUpBolerInStoreAfterChange).toBeUndefined();
		});

		test("displays fuel for a boiler product", async () => {
			const boilerProductWithLPGFuelType: Partial<BoilerProduct> = {
				id: "BOILER_SMALL",
				brandName: "Boiler",
				modelName: "Small Boiler",
				technologyType: "CombiBoiler",
				fuel: "LPG_bulk",
			};
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithLPGFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			const productData = await screen.findByTestId("pcdbProductData");

			expect(productData.textContent).toContain("Fuel:");
			expect(productData.textContent).toContain("LPG (Liquid petroleum gas) - bulk");
		});

		test("shows an error when the selected boiler product uses an energy source that has not been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1, complete: false }],
						complete: false,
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
				data: ref(boilerProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(store.spaceHeating.heatSource.data[0]?.complete).toBe(false);
			expect(store.spaceHeating.heatSource.complete).toBe(false);

			const error = screen.getByTestId("incompatibleEnergySourceError");
			expect(error).toBeDefined();
			expect(error.textContent).toContain(
				"This product uses LPG (Liquid petroleum gas) - bulk which hasn't been added as an energy source for this dwelling.",
			);

			const link = screen.getByRole("link", { name: "General details" });
			expect(link).toBeDefined();
			expect(link.getAttribute("href")).toBe("/dwelling-details/general-details");

			const errorSummary = screen.getByTestId("heatSourceErrorSummary");
			const errorSummaryLink = within(errorSummary).getByRole("link", {
				name: /This product uses LPG \(Liquid petroleum gas\) - bulk/,
			});
			expect(errorSummaryLink.getAttribute("href")).toBe("#incompatibleEnergySource");
		});

		test("shows both validation errors and incompatible energy source error", async () => {
			const boilerWithoutMaxFlowTemp: Partial<HeatSourceData> = {
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c3r8a",
				name: "Boiler 1",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "combiBoiler",
				productReference: "BOILER_SMALL",
				needsSpecifiedLocation: false,
			};

			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boilerWithoutMaxFlowTemp }],
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			const errorSummary = await screen.findByTestId("heatSourceErrorSummary");

			expect(errorSummary.textContent).toContain(
				"Maximum flow temperature is required",
			);

			expect(errorSummary.textContent).toContain(
				"This product uses LPG (Liquid petroleum gas) - bulk which hasn't been added as an energy source for this dwelling.",
			);
		});

		test("does not show an error when the boiler product fuel has been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "LPG_bulk"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(
				screen.queryByTestId("incompatibleEnergySourceError"),
			).toBeNull();
		});

		test("does not show an error when the boiler product fuel is electricity", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "mains_gas"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithElectricityFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(
				screen.queryByTestId("incompatibleEnergySourceError"),
			).toBeNull();
		});

		describe("boiler energy supply", () => {
			beforeEach(async () => {
				store.$patch({
					spaceHeating: {
						heatSource: {
							data: [{
								data: {
									...boiler1,
									energySupply: undefined,
								},
							}],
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

				await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
			});

			afterEach(() => store.$reset());

			test("only displays gaseous energy supplies when product fuel is undefined", async () => {
				expect(screen.getByTestId("energySupply_mains_gas")).toBeDefined();
				expect(screen.queryByTestId("energySupply_electricity")).toBeNull();
			});

			test("requires energy supply when product fuel is undefined", async () => {
				await user.click(screen.getByTestId("saveAndComplete"));

				expect(await screen.findByTestId("energySupply_error")).toBeDefined();
			});
		});

		test("shows energy source field with available LPG fuel types (from dwelling details) when boiler product has a fuel type of LPG bulk", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "LPG_bottled", "LPG_condition_11F"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.getByTestId("energySupply_LPG_bottled")).toBeDefined();
			expect(screen.getByTestId("energySupply_LPG_condition_11F")).toBeDefined();
			expect(screen.queryByTestId("energySupply_electricity")).toBeNull();
		});

		test("does not show energy source field when boiler product fuel is not LPG bulk", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "LPG_bottled", "LPG_condition_11F"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithElectricityFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.queryByTestId("energySupply_electricity")).toBeNull();
			expect(screen.queryByTestId("energySupply_LPG_bottled")).toBeNull();
			expect(screen.queryByTestId("energySupply_LPG_condition_11F")).toBeNull();
		});

		test("saves selected energy source for a boiler product with an LPG bulk fuel type", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "LPG_condition_11F", "LPG_bulk"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("energySupply_LPG_condition_11F"));
			await user.click(screen.getByTestId("saveAndComplete"));

			const savedBoiler = store.spaceHeating.heatSource.data[0]?.data as Extract<HeatSourceData, { typeOfHeatSource: "boiler" }>;

			expect(savedBoiler.energySupply).toBe("LPG_condition_11F");
		});

		test("energy source field shows custom error if no LPG energy sources have been added in dwelling details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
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
				data: ref(boilerProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
			expect(screen.getByText("No LPG energy sources added")).toBeDefined();
			expect(screen.getByRole("link", { name: "Click here to add an LPG energy source" })).toBeDefined();
		});

		test("saves product fuel as energy supply when defined (and not LPG)", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: boiler1 }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "mains_gas"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(boilerProductWithMainsGasFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.queryByTestId("energySupply_mains_gas")).toBeNull();
			expect(screen.getByTestId<HTMLInputElement>("energySupply").type).toBe("hidden");
			expect(screen.getByTestId<HTMLInputElement>("energySupply").value).toBe("mains_gas");

			await user.click(screen.getByTestId("saveAndComplete"));

			const savedBoiler = store.spaceHeating.heatSource.data[0]?.data as Extract<HeatSourceData, { typeOfHeatSource: "boiler" }>;

			expect(savedBoiler.energySupply).toBe("mains_gas");
		});
	});

	describe("heat interface unit", () => {
		beforeEach(() => {
			store.$reset();
		});
		test("'HeatInterfaceUnitSection' component displays when type of heat source is heat interface unit", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{
							data: {
								typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
							} as Partial<HeatNetworkData>,
						}],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));

			expect(screen.getByTestId("name")).toBeDefined();
			expect(screen.getByTestId("selectHeatInterfaceUnit")).toBeDefined();
			expect(screen.getByTestId("associatedHeatNetwork")).toBeDefined();
			expect(screen.getByTestId("maxFlowTemp")).toBeDefined();
			expect(screen.getByTestId("buildingLevelLosses")).toBeDefined();
		});
		test("the 'Select a product' element navigates user to the products page", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{
							data: {
								typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
							} as Partial<HeatNetworkData>,
						}],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));
			await user.click(screen.getByTestId("chooseAProductButton"));
			expect(navigateToMock).toHaveBeenCalledWith("/space-heating/heat-source/0/heat-interface-unit");
		});

		test("renders multiple heat network options when multiple heat networks exist in state", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{
							data: {
								id: "1",
								typeOfHeatNetwork: "communalHeatNetwork",
								name: "Test heat network",
							} as HeatNetworkData,
						},

						{
							data: {
								id: "2",
								typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
								name: "Test sub heat network",
							} as HeatNetworkData,
						},
						],
					},
				},
			});
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));

			const firstOption = screen.getByTestId<HTMLInputElement>("associatedHeatNetwork_1");
			const secondOption = screen.getByTestId<HTMLInputElement>("associatedHeatNetwork_2");

			expect(firstOption).toBeDefined();
			expect(secondOption).toBeDefined();
			expect(firstOption.checked).toBe(false);
			expect(secondOption.checked).toBe(false);
			expect(screen.getByText("Test heat network")).toBeDefined();
			expect(screen.getByText("Test sub heat network")).toBeDefined();
		});

		test("automatically selects heat network when only one heat network is available in state", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{
							data: {
								id: "1",
								typeOfHeatNetwork: "communalHeatNetwork",
								name: "Test heat network",
							} as HeatNetworkData,
						}],
					},
				},
			});

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));
			expect((await screen.findByTestId<HTMLInputElement>("associatedHeatNetwork_1")).checked).toBe(true);
		});

		test("if dwelling is a house, ensure building level losses section is removed from hiu", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{
							data: {
								typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
							} as Partial<HeatNetworkData>,
						}],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: { typeOfDwelling: "house" },
					},
				},
			});
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));

			expect(screen.queryByTestId("buildingLevelLosses")).toBeNull();
		});

		test("if dwelling is a flat (not a house), ensure building level losses section is in hiu", async () => {
			store.$patch({
				spaceHeating: {
					heatNetworks: {
						data: [{
							data: {
								typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
							} as Partial<HeatNetworkData>,
						}],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: { typeOfDwelling: "flat" },
					},
				},
			});
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});
			await user.click(screen.getByTestId("typeOfHeatSource_heatInterfaceUnit"));

			expect(screen.getByTestId("buildingLevelLosses")).toBeDefined();
		});
	});

	describe("heat battery", () => {
		const heatBatteryProduct: Partial<DisplayProduct> = {
			id: "1000",
			brandName: "Brand",
			modelName: "Model",
			technologyType: "HeatBatteryPCM",
		};

		const heatBatteryPcmProductWithFuelType: Partial<HeatBatteryPcmProduct> = {
			id: "1000",
			brandName: "Heat Battery PCM Product",
			modelName: "Heat Battery PCM Model",
			technologyType: "HeatBatteryPCM",
			fuel: "mains_gas",
		};

		const heatBatteryDryCoreProductWithFuelType: Partial<HeatBatteryDryCoreProduct> = {
			id: "1001",
			brandName: "Heat Battery Dry Core Product",
			modelName: "Heat Battery Dry Core Model",
			technologyType: "HeatBatteryDryCore",
			fuel: "LPG_condition_11F",
		};

		const heatBatteryProductWithElectricityFuelType: Partial<HeatBatteryDryCoreProduct> = {
			id: "1002",
			brandName: "Heat Battery Dry Core Product",
			modelName: "Heat Battery Dry Core Model",
			technologyType: "HeatBatteryDryCore",
			fuel: "electricity",
		};

		const heatBatteryProductNoFuelType: Partial<HeatBatteryDryCoreProduct> = {
			id: "1003",
			brandName: "Heat Battery Dry Core Product",
			modelName: "Heat Battery Dry Core Model",
			technologyType: "HeatBatteryDryCore",
		};

		beforeEach(() => {
			mockFetch.mockReturnValue({
				data: ref(heatBatteryProduct),
			});
		});

		const populateValidHeatBatteryForm = async () => {
			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
			await user.type(screen.getByTestId("numberOfUnits"), "1");
		};

		const heatBatteryPCM: HeatSourceData = {
			id: "1b73e247-57c5-26b8-1tbd-83tdkc8c1111",
			name: "Heat battery 1",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryPcm",
			chargingSource: "electricity",
			productReference: "HEAT_BATTERY_SMALL",
			maxFlowTemp: unitValue(32, celsius),
			numberOfUnits: 1,
		};

		const heatBatteryDryCore: HeatSourceData = {
			id: "1b73e247-57c5-26b8-1tbd-83tdkc8c2222",
			name: "Heat battery 2",
			typeOfHeatSource: "heatBattery",
			typeOfHeatBattery: "heatBatteryDryCore",
			productReference: "HEAT_BATTERY_MEDIUM",
			maxFlowTemp: unitValue(32, celsius),
			numberOfUnits: 2,
		};

		test("'HeatBatterySection' component displays when type of heat source is heat battery", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));

			expect(screen.getByTestId("name")).toBeDefined();
			expect(screen.getByTestId("typeOfHeatBattery")).toBeDefined();
			expect(screen.queryByTestId("selectHeatBattery")).toBeDefined();
			expect(screen.getByTestId("numberOfUnits")).toBeDefined();
		});

		test("PCM heat batteries show electricity and wet heat source charging options", async () => {
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("create") });
			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));

			const charging = screen.getByTestId("chargingSource");
			const radios = within(charging).getAllByTestId(/^chargingSource_/);
			expect(radios).toHaveLength(2);
			expect((screen.getByTestId<HTMLInputElement>("chargingSource_wetHeatSource"))).toBeDefined();
			expect((screen.getByTestId<HTMLInputElement>("chargingSource_electricity")).checked).toBe(false);
			expect((screen.getByTestId<HTMLInputElement>("chargingSource_wetHeatSource")).checked).toBe(false);
			expect(screen.queryByTestId("chargingHeatSourceId")).toBeNull();
		});

		test("PCM heat batteries require a charging option", async () => {
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("create") });
			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("chargingSource_error")).toBeDefined();
			expect(store.spaceHeating.heatSource.data[0]?.complete).not.toBe(true);
		});
		test("shows charging options when heat battery pcm is selected", async () => {
			store.$patch({ domesticHotWater: { heatSources: { data: [] } } });
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("create") });

			const absentChargingOptions = screen.queryByTestId("chargingSource");
			expect(absentChargingOptions).toBeNull();
			const chargingOptions = screen.queryAllByTestId(/^chargingSource_/);
			expect(chargingOptions).toHaveLength(0);

			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
			const charging = screen.getByTestId("chargingSource");
			expect(charging).toBeDefined();

		});

		test("PCM heat battery show link to create heat source when wet heat source is selected and no existing heat source is available", async () => {
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("create") });
			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));

			const link = screen.getByTestId("createHeatSourceLink");
			expect(link).toBeDefined();
			expect(link.getAttribute("href")).toBe(getUrl("heatSourceCreate"));
		});

		test("wet charging lists previously added boilers and heat pumps", async () => {
			const heatPump: HeatSourceData = {
				id: "space-heat-pump",
				name: "Space heating heat pump",
				typeOfHeatSource: "heatPump",
				typeOfHeatPump: "airSource",
				productReference: "HEATPUMP-SMALL",
				maxFlowTemp: unitValue(7, celsius),
			};
			const hotWaterBoiler: DomesticHotWaterHeatSourceData = {
				id: "hot-water-boiler",
				name: "Hot water boiler",
				isExistingHeatSource: false,
				coldWaterSource: "headerTank",
				heatSourceId: "NEW_HEAT_SOURCE",
				typeOfHeatSource: "boiler",
				typeOfBoiler: "combiBoiler",
				productReference: "BOILER_SMALL",
				needsSpecifiedLocation: false,
				maxFlowTemp: unitValue(12, celsius),
			};


			store.$patch({
				spaceHeating: { heatSource: { data: [{ data: heatBatteryPCM }, { data: heatPump }, { data: boiler1 }, { data: heatBatteryDryCore }] } },
				domesticHotWater: {
					heatSources: {
						data: [{
							data: hotWaterBoiler,
						}],
					},
				},
			});
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));

			const sources = screen.getByTestId("chargingHeatSourceId");
			expect(within(sources).getAllByTestId(/^chargingHeatSourceId_/)).toHaveLength(3);
			expect(screen.getByTestId(`chargingHeatSourceId_${heatPump.id}`)).toBeDefined();
			expect(screen.getByTestId(`chargingHeatSourceId_${boiler1.id}`)).toBeDefined();
			expect(screen.getByTestId(`chargingHeatSourceId_${hotWaterBoiler.id}`)).toBeDefined();

			await user.click(screen.getByTestId(`chargingHeatSourceId_${boiler1.id}`));
			expect(store.spaceHeating.heatSource.data[0]?.data).toMatchObject({
				chargingSource: "wetHeatSource",
				wetHeatSourceId: boiler1.id,
			});

			await user.click(screen.getByTestId("chargingSource_electricity"));
			expect(screen.queryByTestId("chargingHeatSourceId")).toBeNull();
			expect(store.spaceHeating.heatSource.data[0]?.data).toMatchObject({
				chargingSource: "electricity",
			});
			expect(store.spaceHeating.heatSource.data[0]?.data).not.toHaveProperty("wetHeatSourceId");
		});

		test("wet charging requires a heat source", async () => {
			store.$patch({ spaceHeating: { heatSource: { data: [{ data: heatBatteryPCM }, { data: boiler1 }, { data: boosterHeatPump }] } } });
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect(await screen.findByTestId("chargingHeatSourceId_error")).toBeDefined();
			expect(store.spaceHeating.heatSource.data[0]?.complete).toBeFalsy();
		});

		test("wet charging defaults to only source if only one viable heat source exists", async () => {
			store.$patch({
				spaceHeating: { heatSource: { data: [{ data: heatBatteryPCM }, { data: boiler1 }] } },
			});
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });
			await user.click(screen.getByTestId("chargingSource_wetHeatSource"));

			const sources = screen.getByTestId("chargingHeatSourceId");
			expect(within(sources).getAllByTestId(/^chargingHeatSourceId_/)).toHaveLength(1);
			expect(screen.getByTestId<HTMLInputElement>(`chargingHeatSourceId_${boiler1.id}`).checked).toBe(true);
			expect(store.spaceHeating.heatSource.data[0]?.data).toMatchObject({
				chargingSource: "wetHeatSource",
				wetHeatSourceId: boiler1.id,
			});
		});

		test("dry core heat batteries do not show the charging question", async () => {
			store.$patch({ spaceHeating: { heatSource: { data: [{ data: heatBatteryDryCore }] } } });
			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.queryByTestId("chargingSource")).toBeNull();
		});

		test("the 'Select a product' element navigates user to the products page", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
			await user.click(screen.getByTestId("chooseAProductButton"));

			expect(navigateToMock).toHaveBeenCalledWith("/space-heating/heat-source/0/heat-battery-pcm");
		});

		test("heat battery data is saved to store state when form is valid", async () => {
			vi.mocked(uuidv4).mockReturnValue(heatBatteryPCM.id as unknown as Buffer);

			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await populateValidHeatBatteryForm();

			const { data } = store.spaceHeating.heatSource;
			expect(data[0]?.data).toEqual({
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c1111",
				name: "PCM heat battery",
				typeOfHeatSource: "heatBattery",
				typeOfHeatBattery: "heatBatteryPcm",
				productReference: "",
				numberOfUnits: 1,
			});
		});

		test("form is prepopulated when data exists in state", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryPCM }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect((await screen.findByTestId("typeOfHeatSource_heatBattery")).hasAttribute("checked"));
			expect((await screen.findByTestId<HTMLInputElement>("name")).value).toBe("Heat battery 1");
			expect((await screen.findByTestId("typeOfHeatBattery_heatBatteryPcm")).hasAttribute("checked"));
			expect((await screen.findByTestId<HTMLInputElement>("numberOfUnits")).value).toBe("1");
		});

		test("heat battery is updated when data with id exists in store", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryPCM }, { data: heatBatteryDryCore }],
					},
				},
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("1") });

			await user.clear(screen.getByTestId("name"));
			await user.type(screen.getByTestId("name"), "Updated heat battery");
			await user.tab();
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.spaceHeating.heatSource;

			expect(data[1]!.data.id).toBe(heatBatteryDryCore.id);
			expect(data[1]!.data.name).toBe("Updated heat battery");
		});

		test("required error messages are displayed when empty form is submitted", async () => {
			await renderSuspended(HeatSourceForm, {
				route: {
					params: { "heatSource": "create" },
				},
			});

			await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
			await user.click(screen.getByTestId("saveAndComplete"));

			expect((await screen.findByTestId("typeOfHeatBattery_error"))).toBeDefined();
		});

		test("shows an error when the selected heat battery pcm product uses an energy source that has not been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryPCM }],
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
				data: ref(heatBatteryPcmProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			const error = screen.getByTestId("incompatibleEnergySourceError");
			expect(error).toBeDefined();
			expect(error.textContent).toContain(
				"This product uses Mains gas which hasn't been added as an energy source for this dwelling.",
			);

			const link = screen.getByRole("link", { name: "General details" });
			expect(link).toBeDefined();
			expect(link.getAttribute("href")).toBe("/dwelling-details/general-details");

			const errorSummary = screen.getByTestId("heatSourceErrorSummary");
			const errorSummaryLink = within(errorSummary).getByRole("link", {
				name: /This product uses Mains gas/,
			});
			expect(errorSummaryLink.getAttribute("href")).toBe("#incompatibleEnergySource");
		});

		test("shows an error when the selected heat battery dry core product uses an energy source that has not been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryPCM, complete: false }],
						complete: false,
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
				data: ref(heatBatteryDryCoreProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			const error = screen.getByTestId("incompatibleEnergySourceError");

			expect(error).toBeDefined();
			expect(error.textContent).toContain(
				"This product uses LPG (Liquid petroleum gas) - condition 11F which hasn't been added as an energy source for this dwelling.",
			);

			const link = screen.getByRole("link", { name: "General details" });

			expect(link).toBeDefined();
			expect(link.getAttribute("href")).toBe("/dwelling-details/general-details");
		});

		test("shows both validation errors and incompatible energy source error", async () => {
			const heatBatteryWithoutMaxFlowTemp: Partial<HeatSourceData> = {
				id: "1b73e247-57c5-26b8-1tbd-83tdkc8c1111",
				name: "Heat battery 1",
				typeOfHeatSource: "heatBattery",
				typeOfHeatBattery: "heatBatteryPcm",
				productReference: "HEAT_BATTERY_SMALL",
				numberOfUnits: 1,
			};

			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryWithoutMaxFlowTemp }],
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(heatBatteryPcmProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			const errorSummary = await screen.findByTestId("heatSourceErrorSummary");

			expect(errorSummary.textContent).toContain(
				"Maximum flow temperature is required",
			);

			expect(errorSummary.textContent).toContain(
				"This product uses Mains gas which hasn't been added as an energy source for this dwelling.",
			);
		});

		test("does not show an error when the heat battery product fuel has been added to general details", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryPCM }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "mains_gas"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(heatBatteryPcmProductWithFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(
				screen.queryByTestId("incompatibleEnergySourceError"),
			).toBeNull();
		});

		test("does not show an error when the heat battery product fuel is electricity", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: heatBatteryPCM }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: {
							fuelType: ["electricity", "mains_gas"],
						},
					},
				},
			});

			mockFetch.mockReturnValue({
				data: ref(heatBatteryProductWithElectricityFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("saveAndComplete"));

			expect(
				screen.queryByTestId("incompatibleEnergySourceError"),
			).toBeNull();
		});

		test("does not show energy supply field when dry core product has fuel", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: { ...heatBatteryDryCore } }],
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
				data: ref(heatBatteryProductWithElectricityFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.queryByTestId("energySupply_electricity")).toBeNull();
		});

		test("shows energy supply field when dry core product does not have fuel", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: { ...heatBatteryDryCore } }],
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
				data: ref(heatBatteryProductNoFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.getByTestId("energySupply_electricity")).toBeDefined();
		});

		test("does not show energy supply field for PCM without product fuel", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: { ...heatBatteryPCM } }],
					},
				},
				dwellingDetails: {
					generalSpecifications: {
						data: { fuelType: ["electricity", "mains_gas"] },
					},
				},
			});
			mockFetch.mockReturnValue({ data: ref(heatBatteryProduct) });

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			expect(screen.queryByTestId("energySupply")).toBeNull();
		});

		test("saves energy supply when dry core product does not have fuel", async () => {
			store.$patch({
				spaceHeating: {
					heatSource: {
						data: [{ data: { ...heatBatteryDryCore } }],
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
				data: ref(heatBatteryProductNoFuelType),
			});

			await renderSuspended(HeatSourceForm, { route: spaceHeatingHeatSourceRoute("0") });

			await user.click(screen.getByTestId("energySupply_electricity"));
			await user.click(screen.getByTestId("saveAndComplete"));

			const savedHeatBattery = store.spaceHeating.heatSource.data[0]?.data as Extract<HeatSourceData, { typeOfHeatSource: "heatBattery" }>;

			expect(savedHeatBattery).toMatchObject({
				typeOfHeatBattery: "heatBatteryDryCore",
				energySupply: "electricity",
			});
		});

		describe("heat battery default name", () => {
			it("creates a new heat battery with default name", async () => {
				await renderSuspended(HeatSourceForm, {
					route: {
						params: { "heatSource": "create" },
					},
				});

				await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
				await user.tab();

				const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
				expect(actualHeatSource.data.name).toBe("Heat battery");
			});

			it("adds heat battery type to name when type has been selected", async () => {
				await renderSuspended(HeatSourceForm, {
					route: {
						params: { "heatSource": "create" },
					},
				});
				await user.click(screen.getByTestId("typeOfHeatSource_heatBattery"));
				await user.click(screen.getByTestId("typeOfHeatBattery_heatBatteryPcm"));
				await user.tab();

				const actualHeatSource = store.spaceHeating.heatSource.data[0]!;
				expect(actualHeatSource.data.name).toBe("PCM heat battery");
			});
		});
	});
});

