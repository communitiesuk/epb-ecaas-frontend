import { mockNuxtImport, renderSuspended } from "@nuxt/test-utils/runtime";
import userEvent from "@testing-library/user-event";
import { screen, waitFor } from "@testing-library/vue";
import type { BoilerProduct, DisplayProduct, HeatPumpProduct, PaginatedResult } from "~/pcdb/pcdb.types";
import { mockReactiveRouteWithPath } from "~/test-utils/mockReactiveRouteWithPath.ts";
import Products from "./index.vue";

const { mockFetch, mockClientFetch, mockRoute, mockNavigateTo } = vi.hoisted(() => ({
	mockFetch: vi.fn(),
	mockClientFetch: vi.fn(),
	mockRoute: vi.fn(),
	mockNavigateTo: vi.fn(),
}));
const SPACE_HEATING_HEAT_SOURCE_PATH = "/space-heating/heat-source";
describe("Heat source products page", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	const user = userEvent.setup();

	mockNuxtImport("useFetch", () => mockFetch);
	mockNuxtImport("$fetch", () => mockClientFetch);
	mockNuxtImport("useRoute", () => () => mockReactiveRouteWithPath(SPACE_HEATING_HEAT_SOURCE_PATH, mockRoute));
	mockNuxtImport("navigateTo", () => mockNavigateTo);

	afterEach(() => {
		mockFetch.mockReset();
		mockRoute.mockReset();

		store.$reset();
	});

	const MOCKED_HEAT_PUMPS: PaginatedResult<DisplayProduct> = {
		data: [
			{
				displayProduct: true,
				id: "1000",
				brandName: "Test",
				modelName: "Small Heat Pump",
				modelQualifier: "HPSMALL",
				technologyType: "AirSourceHeatPump",
			},
			{
				displayProduct: true,
				id: "1001",
				brandName: "Test",
				modelName: "Medium Heat Pump",
				modelQualifier: "HPMEDIUM",
				technologyType: "AirSourceHeatPump",
			},
			{
				displayProduct: true,
				id: "1002",
				brandName: "Test",
				modelName: "Large Heat Pump",
				modelQualifier: "HPLARGE",
				technologyType: "AirSourceHeatPump",
			},
			{
				displayProduct: true,
				id: "1003",
				brandName: "Test",
				modelName: "Hybrid Heat Pump",
				technologyType: "HybridHeatPump",
				boilerProductID: "2000",
			},
			{
				displayProduct: true,
				id: "1001",
				brandName: "Test",
				modelName: "Booster Heat Pump",
				technologyType: "BoosterHeatPump",
			},
		],
	};

	const heatSource1: Partial<HeatSourceData> = {
		id: "463c94f6-566c-49b2-af27-222222222",
		name: "Heat source 1",
		typeOfHeatSource: "heatPump",
	};

	const heatNetwork: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-333333333",
		name: "Sleeved District Heat Network",
		typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
	};

	const combiBoiler1: Partial<HeatSourceData> = {
		id: "463c94f6-566c-49b2-af27-444444444",
		name: "Combi boiler",
		typeOfHeatSource: "boiler",
		typeOfBoiler: "combiBoiler",
	};

	beforeEach(async () => {
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [
						{ data: { ...heatSource1 } },
						{ data: combiBoiler1 },
					],
				},
			},
		});

		mockClientFetch.mockResolvedValue(
			{ technologyType: "AirSourceHeatPump", sinkType: "Water" },
		);
		mockFetch.mockImplementation((url: string) => ({
			data: ref(url === "/api/products"
				? MOCKED_HEAT_PUMPS
				: { id: url.split("/").at(-1), technologyType: "AirSourceHeatPump", sinkType: "Water" }),
		}));
	});

	afterEach(() => {
		mockFetch.mockReset();
		mockClientFetch.mockReset();
		mockRoute.mockReset();

		store.$reset();
	});

	test("title dependant on the type of heat pump", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		expect(
			screen.getByRole("heading", { name: "Select a heat pump" }),
		);
	});

	test("when a user selects a product its product reference gets stored", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_1"));

		expect(
			store.spaceHeating.heatSource.data[0]!.data,
		).toEqual(expect.objectContaining({ productReference: MOCKED_HEAT_PUMPS.data[1]?.id }));
	});

	//Unsure how to handle this with the heat network input being removed, but currently HIUs aren't an option so review this later
	test.skip("when a user selects a heat interface unit product its product reference gets stored", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "1",
				products: "heat-interface-unit",
			},
			path: "/1/heat-interface-unit",
		});

		const mockedHeatInterfaceUnits: PaginatedResult<DisplayProduct> = {
			data: [
				{
					displayProduct: true,
					id: "1000",
					brandName: "HEM Default",
					modelName: "Heat Interface Unit",
					technologyType: "HeatInterfaceUnit",
				},
			],
		};

		mockFetch.mockReturnValue({
			data: ref(mockedHeatInterfaceUnits),
		});

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_0"));

		expect(
			store.spaceHeating.heatSource.data[1]!.data,
		).toEqual(expect.objectContaining({ heatInterfaceUnitProductReference: mockedHeatInterfaceUnits.data[0]?.id }));
	});

	test("Form marks that it needs a specified boiler location when boiler location is 'unknown'", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "1",
				products: "combi-boiler",
			},
			path: "/1/combi-boiler",
		});

		const mockedCombiBoilers: PaginatedResult<DisplayProduct> = {
			data: [
				{
					displayProduct: true,
					id: "1000",
					brandName: "HEM Default",
					modelName: "Combi Boiler",
					technologyType: "CombiBoiler",
					boilerLocation: "unknown",
				},
			],
		};

		mockFetch.mockReturnValue({
			data: ref(mockedCombiBoilers),
		});

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_0"));

		expect(
			store.spaceHeating.heatSource.data[1]!.data,
		).toEqual(expect.objectContaining({ needsSpecifiedLocation: true }));
	});

	test("'Back to heat source' navigates user to the heat source at the correct index", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);
		const backButton = screen.getByTestId("backToHeatSourceButton");

		expect(backButton.getAttribute("href")).toBe(
			"/space-heating/heat-source/0",
		);
	});

	test("standard PCDB search and product table is displayed when selecting a product other than heat networks", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		expect(screen.getByTestId("productsTable")).toBeDefined();
	});

	test("a boiler heat source is created when a hybrid heat pump is selected", async () => {
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [
						{ data: heatSource1 },
					],
				},
			},
		});

		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		mockFetch.mockReturnValueOnce({
			data: ref(MOCKED_HEAT_PUMPS),
		});

		const mockBoiler: Partial<BoilerProduct> = {
			id: "2000",
			brandName: "Test",
			modelName: "Combi boiler",
			technologyType: "CombiBoiler",
		};

		mockFetch.mockReturnValueOnce({
			data: ref(mockBoiler),
		});

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_3"));

		const heatSources = store.spaceHeating.heatSource.data;

		expect(heatSources.length).toBe(2);

		expect(heatSources[1]?.data).toEqual(expect.objectContaining({
			name: "Combi boiler",
			productReference: "2000",
			packagedProductReference: "1003",
			typeOfHeatSource: "boiler",
			typeOfBoiler: "combiBoiler",
		}));
	});

	test("a mechanical ventilation entry gets created when an exhaust air heat pump is selected", async () => {
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [
						{ data: heatSource1 },
					],
				},
			},
		});

		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		const exhaustAirHeatPumpProduct: PaginatedResult<DisplayProduct> = {
			data: [{
				displayProduct: true,
				id: "1000",
				brandName: "Test",
				modelName: "Exhaust Air Heat Pump",
				technologyType: "ExhaustAirMvhrHeatPump",
			}],
		};

		mockFetch.mockReturnValueOnce({
			data: ref(exhaustAirHeatPumpProduct),
		});
		mockClientFetch.mockResolvedValueOnce({ id: "1000", technologyType: "ExhaustAirMvhrHeatPump", sinkType: "Water" });

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_0"));

		const mechanicalVentildationData = store.infiltrationAndVentilation.mechanicalVentilation.data;
		const expectedData: Partial<MechanicalVentilationData> = {
			name: "Exhaust air MVHR HP",
			typeOfMechanicalVentilationOptions: "MVHR",
			productReference: "1000",
			packagedProductReference: "1000",
		};

		expect(mechanicalVentildationData.length).toBe(1);
		expect(mechanicalVentildationData[0]?.data).toStrictEqual(expect.objectContaining(expectedData));
	});

	test("selecting a heat pump with cylinder should throw an error and redirect to the space heating form", async () => {
		const heatPump: Partial<HeatSourceData> = {
			id: "463c94f6-566c-49b2-af27-222222222",
			name: "Heat source 1",
			typeOfHeatSource: "heatPump",
		};

		const hotWaterHeatPump: Partial<DomesticHotWaterHeatSourceData> = {
			id: "c4f9f615-4ee8-49f0-b3bd-a48fc359dc24",
			isExistingHeatSource: true,
			createdAutomatically: true,
			heatSourceId: heatSource1.id,
		};

		const cylinderData: Partial<WaterStorageData> = {
			id: "5e267b2a-e3d6-4cfc-a776-30516527be4e",
			name: "Hot water cylinder",
			typeOfWaterStorage: "hotWaterCylinder",
			packagedProductReference: "1000",
			storageCylinderVolume: unitValue(20, "litres"),
			dailyEnergyLoss: 10,
		};

		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [
						{ data: heatPump },
					],
				},
			},
			domesticHotWater: {
				heatSources: {
					data: [
						{ data: hotWaterHeatPump },
					],
				},
				waterStorage: {
					data: [
						{ data: cylinderData },
					],
				},
			},
		});

		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		const heatPumpProduct: PaginatedResult<DisplayProduct> = {
			data: [{
				displayProduct: true,
				id: "1000",
				brandName: "Test",
				modelName: "Heat Pump",
				technologyType: "AirSourceHeatPump",
				vesselType: "Integral",
			}],
		};

		mockFetch.mockReturnValueOnce({ data: ref(heatPumpProduct) });
		mockClientFetch.mockResolvedValueOnce({ id: "1000", technologyType: "AirSourceHeatPump", sinkType: "Water", vesselType: "Integral" });
		mockNavigateTo.mockClear();

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_0"));

		await waitFor(() => {
			expect(mockNavigateTo).toHaveBeenCalledWith("/space-heating/heat-source/0?error=DHW_HEAT_SOURCE_CONFLICT");
		});
		expect(store.spaceHeating.heatSource.data[0]?.data.productReference).toBeUndefined();
		expect(store.domesticHotWater.heatSources.data.length).toBe(1);
		expect(store.domesticHotWater.waterStorage.data.length).toBe(1);
	});

	test("selecting a HEM default air-to-air heat pump succeeds when a standalone hot water cylinder exists", async () => {
		const cylinder: Partial<WaterStorageData> = {
			id: "5e267b2a-e3d6-4cfc-a776-30516527be4e",
			name: "Hot water cylinder",
			typeOfWaterStorage: "hotWaterCylinder",
			storageCylinderVolume: unitValue(20, "litres"),
			dailyEnergyLoss: 10,
		};
		const product: DisplayProduct = {
			displayProduct: true,
			id: "1000",
			brandName: "HEM Default",
			modelName: "Air-to-air heat pump",
			technologyType: "AirSourceHeatPump",
		};
		const productDetails: Partial<HeatPumpProduct> = {
			id: product.id,
			brandName: product.brandName,
			modelName: product.modelName,
			technologyType: "AirSourceHeatPump",
			sourceType: "OutsideAir",
			sinkType: "Air",
		};

		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{
						data: {
							id: "463c94f6-566c-49b2-af27-222222222",
							name: "Heat source 1",
							typeOfHeatSource: "heatPump",
						},
					}],
				},
			},
			domesticHotWater: {
				heatSources: { data: [] },
				waterStorage: { data: [{ data: cylinder }] },
			},
		});
		mockRoute.mockReturnValue({
			params: { heatSource: "0", products: "heat-pump" },
			path: "/0/heat-pump",
		});
		mockFetch.mockReset();
		mockFetch.mockReturnValueOnce({ data: ref({ data: [product] }) });
		mockClientFetch.mockResolvedValue(productDetails);
		mockNavigateTo.mockClear();

		await renderSuspended(Products);
		await user.click(screen.getByTestId("selectProductButton_0"));

		await waitFor(() => {
			expect(store.spaceHeating.heatSource.data[0]?.data.productReference).toBe(product.id);
			expect(mockNavigateTo).toHaveBeenCalledWith("/space-heating/heat-source/0");
		});
		expect(mockNavigateTo).not.toHaveBeenCalledWith("/space-heating/heat-source/0?error=DHW_HEAT_SOURCE_CONFLICT");
		expect(store.spaceHeating.heatSource.data).toHaveLength(1);
		expect(store.domesticHotWater.heatSources.data).toHaveLength(0);
		expect(store.domesticHotWater.waterStorage.data).toHaveLength(1);
		expect(store.domesticHotWater.waterStorage.data[0]?.data).toEqual(cylinder);
	});

	test("stores sinktype when a heat pump is selected", async () => {
		const product: DisplayProduct = {
			displayProduct: true,
			id: "1000",
			brandName: "HEM Default",
			modelName: "Air-to-air heat pump",
			technologyType: "AirSourceHeatPump",
		};
		const productDetails: Partial<HeatPumpProduct> = {
			id: product.id,
			brandName: product.brandName,
			modelName: product.modelName,
			technologyType: "AirSourceHeatPump",
			sourceType: "OutsideAir",
			sinkType: "Air",
		};

		store.$patch({
			spaceHeating: {
				heatSource: {
					data: [{
						data: {
							id: "463c94f6-566c-49b2-af27-222222222",
							name: "Heat source 1",
							typeOfHeatSource: "heatPump",
						},
					}],
				},
			},
		});
		mockRoute.mockReturnValue({
			params: { heatSource: "0", products: "heat-pump" },
			path: "/0/heat-pump",
		});

		mockFetch.mockReturnValueOnce({ data: ref({ data: [product] }) });
		mockClientFetch.mockResolvedValue(productDetails);

		await renderSuspended(Products);
		await user.click(screen.getByTestId("selectProductButton_0"));

		await waitFor(() => {
			expect((store.spaceHeating.heatSource.data[0]?.data as { sinkType: string }).sinkType).toBe("Air");
		});
	});

	test("only shows non booster heat pumps when a heat network has not been added", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		expect(screen.getByText("Small Heat Pump")).toBeDefined();
		expect(screen.getByText("Medium Heat Pump")).toBeDefined();
		expect(screen.getByText("Large Heat Pump")).toBeDefined();
		expect(screen.queryByText("Booster Heat Pump")).toBeNull();
	});

	test("only shows booster heat pump types if a heat network has been added", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: heatNetwork, complete: true }],
				},
			},
		});

		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		expect(screen.queryByText("Small Heat Pump")).toBeNull();
		expect(screen.queryByText("Medium Heat Pump")).toBeNull();
		expect(screen.queryByText("Large Heat Pump")).toBeNull();
		expect(screen.getByText("Booster Heat Pump")).toBeDefined();
	});

	test("displays hint text to explain no booster heat pumps are on products page as no heat network has been added", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		expect(screen.getByText("No booster heat pumps are shown in this list. They cannot be added as there is no heat network.")).toBeDefined();
	});

	test("does not display hint text to explain no booster heat pumps are on products page if a heat network has been added", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: heatNetwork, complete: true }],
				},
			},
		});

		mockRoute.mockReturnValue({
			params: {
				heatSource: "0",
				products: "heat-pump",
			},
			path: "/0/heat-pump",
		});

		await renderSuspended(Products);

		expect(screen.queryByText("No booster heat pumps are shown in this list. They cannot be added as there is no heat network.")).toBeNull();
	});
});