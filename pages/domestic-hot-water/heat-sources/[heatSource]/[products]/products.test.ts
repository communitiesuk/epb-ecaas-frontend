import { mockNuxtImport, renderSuspended } from "@nuxt/test-utils/runtime";
import userEvent from "@testing-library/user-event";
import { screen } from "@testing-library/vue";
import type { BoilerProduct, DisplayProduct, PaginatedResult } from "~/pcdb/pcdb.types";
import { mockReactiveRouteWithPath } from "~/test-utils/mockReactiveRouteWithPath";
import Products from "./index.vue";

const { mockFetch, mockClientFetch, mockRoute, mockNavigateTo } = vi.hoisted(() => ({
	mockFetch: vi.fn(),
	mockClientFetch: vi.fn(),
	mockRoute: vi.fn(),
	mockNavigateTo: vi.fn(),
}));

const DHW_HEAT_SOURCE_BASE_PATH = "/domestic-hot-water/heat-sources";

describe("Heat source products page", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	const user = userEvent.setup();

	mockNuxtImport("useFetch", () => mockFetch);
	mockNuxtImport("$fetch", () => mockClientFetch);
	mockNuxtImport("useRoute", () => () => mockReactiveRouteWithPath(DHW_HEAT_SOURCE_BASE_PATH, mockRoute));
	mockNuxtImport("navigateTo", () => mockNavigateTo);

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
				id: "1004",
				brandName: "Test",
				modelName: "Hybrid Heat Pump",
				technologyType: "HybridHeatPump",
				boilerProductID: "2000",
			},
			{
				displayProduct: true,
				id: "1005",
				brandName: "Test",
				modelName: "Booster Heat Pump",
				technologyType: "BoosterHeatPump",
			},
		],
	};

	const HOT_WATER_HEAT_PUMPS: PaginatedResult<DisplayProduct> = {
		data: [{
			displayProduct: true,
			id: "1003",
			brandName: "Test",
			modelName: "Small Hot Water Only Heat Pump",
			modelQualifier: "HWHPSMALL",
			technologyType: "HotWaterOnlyHeatPump",
		}],
	};

	const heatSource1: Partial<DomesticHotWaterHeatSourceData> = {
		id: "463c94f6-566c-49b2-af27-222222222",
		name: "Heat source 1",
		typeOfHeatSource: "heatPump",
		isExistingHeatSource: false,
	};

	const heatSource2: Partial<DomesticHotWaterHeatSourceData> = {
		id: "463c94f6-566c-49b2-af27-111111111",
		name: "Heat source 2",
		typeOfHeatSource: "heatPump",
		typeOfHeatPump: "airSource",
	};

	const combiBoiler1: Partial<HeatSourceData> = {
		id: "463c94f6-566c-49b2-af27-444444444",
		name: "Heat network 1",
		typeOfHeatSource: "boiler",
		typeOfBoiler: "combiBoiler",
	};

	const heatNetwork: Partial<HeatNetworkData> = {
		id: "463c94f6-566c-49b2-af27-333333333",
		name: "Sleeved District Heat Network",
		typeOfHeatNetwork: "sleevedDistrictHeatNetwork",
	};

	beforeEach(() => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
					data: [
						{ data: heatSource1 },
						{ data: heatSource2 },
						{ data: combiBoiler1 },
					],
				},
			},
		});

		mockFetch.mockReturnValue({
			data: ref({ ...MOCKED_HEAT_PUMPS }),
		});
		mockClientFetch.mockResolvedValue(
			{ technologyType: "AirSourceHeatPump", sinkType: "Water" },
		);
	});

	afterEach(() => {
		store.$reset();

		mockFetch.mockReset();
		mockClientFetch.mockReset();
		mockRoute.mockReset();
		mockNavigateTo.mockReset();
	});

	test("title dependant on the type of heat source", async () => {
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
				heatSource: "1",
				products: "heat-pump",
			},
			path: "/1/heat-pump",
		});

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_1"));

		expect(
			store.domesticHotWater.heatSources.data[1]!.data,
		).toEqual(expect.objectContaining({ productReference: MOCKED_HEAT_PUMPS.data[1]?.id }));
	});

	test("Form marks that boiler location does not need to be specified when boiler location is 'internal'", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "2",
				products: "combi-boiler",
			},
			path: "/2/combi-boiler",
		});

		const mockedCombiBoilers: PaginatedResult<DisplayProduct> = {
			data: [
				{
					displayProduct: true,
					id: "1000",
					brandName: "HEM Default",
					modelName: "Combi Boiler",
					technologyType: "CombiBoiler",
					boilerLocation: "internal",
				},
			],
		};

		mockFetch.mockReturnValue({
			data: ref(mockedCombiBoilers),
		});

		await renderSuspended(Products);

		await user.click(screen.getByTestId("selectProductButton_0"));

		expect(
			store.domesticHotWater.heatSources.data[2]!.data,
		).toEqual(expect.objectContaining({ needsSpecifiedLocation: false }));
	});

	test("makes additional fetch for hot water only heat pumps if pageId is heatPump", async () => {
		store.$patch({
			spaceHeating: {
				heatNetworks: {
					data: [{ data: heatNetwork, complete: true }],
				},
			},
		});

		mockRoute.mockReturnValue({
			params: {
				heatSource: "1",
				products: "heat-pump",
			},
			path: "/1/heat-pump",
		});

		mockFetch
			.mockReturnValueOnce({
				data: ref({ ...MOCKED_HEAT_PUMPS }),
			})
			.mockReturnValueOnce({
				data: ref({ ...HOT_WATER_HEAT_PUMPS }),
			});

		await renderSuspended(Products);

		expect(mockFetch).toHaveBeenCalledTimes(2);

		const expectedProducts = [
			...MOCKED_HEAT_PUMPS.data,
			...HOT_WATER_HEAT_PUMPS.data,
		].filter(product => product.technologyType === "BoosterHeatPump");

		expect(screen.queryAllByTestId("productRow")).toHaveLength(
			expectedProducts.length,
		);
	});

	test("a boiler heat source is created when a hybrid heat pump is selected", async () => {
		store.$patch({
			domesticHotWater: {
				heatSources: {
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
			data: ref({ ...MOCKED_HEAT_PUMPS }),
		}).mockReturnValueOnce({
			data: ref({ ...HOT_WATER_HEAT_PUMPS }),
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

		const heatSources = store.domesticHotWater.heatSources.data;

		expect(heatSources.length).toBe(2);

		expect(heatSources[1]?.data).toStrictEqual(expect.objectContaining({
			name: "Combi boiler",
			productReference: "2000",
			packagedProductReference: "1004",
			typeOfHeatSource: "boiler",
			typeOfBoiler: "combiBoiler",
		}));
	});

	test("'Back to heat source' navigates user to the heat source at the correct index", async () => {
		mockRoute.mockReturnValue({
			params: {
				heatSource: "1",
				products: "heat-pump",
			},
			path: "/1/heat-pump",
		});

		await renderSuspended(Products);
		const backButton = screen.getByTestId("backToHeatSourceButton");

		expect(backButton.getAttribute("href")).toBe(
			"/domestic-hot-water/heat-sources/1",
		);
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

		expect(screen.getAllByText("Small Heat Pump")).toBeDefined();
		expect(screen.getAllByText("Medium Heat Pump")).toBeDefined();
		expect(screen.getAllByText("Large Heat Pump")).toBeDefined();
		expect(screen.getAllByText("Hybrid Heat Pump")).toBeDefined();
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

		expect(screen.queryAllByText("Small Heat Pump")).toHaveLength(0);
		expect(screen.queryAllByText("Medium Heat Pump")).toHaveLength(0);
		expect(screen.queryAllByText("Large Heat Pump")).toHaveLength(0);
		expect(screen.queryAllByText("Hybrid Heat Pump")).toHaveLength(0);
		expect(screen.getAllByText("Booster Heat Pump")).toBeDefined();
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