import { mockNuxtImport, renderSuspended } from "@nuxt/test-utils/runtime";
import userEvent from "@testing-library/user-event";
import { screen } from "@testing-library/vue";
import { mockBatchFetchProducts } from "~/test-utils/mockBatchFetchProducts";
import { degrees } from "~/utils/units/angle";
import { metresSquare, millimetresSquare } from "~/utils/units/area";
import { cubicMetrePerHourPerSquareMetre, litrePerSecond } from "~/utils/units/flowRate";
import { metre, millimetre } from "~/utils/units/length";
import { watt, wattsPerLitrePerSecond } from "~/utils/units/power";
import { wattsPerMeterKelvin } from "~/utils/units/thermalConductivity";
import MechanicalVentilationOverview from "../infiltration-and-ventilation/mechanical-ventilation/index.vue";
import Summary from "./summary.vue";

vi.mock("uuid");

const { mockFetch } = vi.hoisted(() => ({
	mockFetch: vi.fn(),
}));

mockNuxtImport("useFetch", () => mockFetch);

const mvhrData: MechanicalVentilationData = {
	id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506g",
	name: "Mechanical name 1",
	typeOfMechanicalVentilationOptions: "MVHR",
	airFlowRate: {
		amount: 12,
		unit: "litres per second",
	},
	mvhrLocation: "inside",
	productReference: "1000",
	midHeightOfAirFlowPathForExhaust: 1.5,
	orientationOfExhaust: 90,
	pitchOfExhaust: 10,
	midHeightOfAirFlowPathForIntake: 1.5,
	orientationOfIntake: 80,
	pitchOfIntake: 10,
	installedUnderApprovedScheme: true,
	measuredFanPowerAndAirFlowRateKnown: true,
	measuredFanPower: 20,
	measuredAirFlowRate: 10,
	associatedItemId: "none",
	hasAssociatedItem: false,
	pitch: 90,
	orientation: 180,
};

const centralisedMvData: MechanicalVentilationData = {
	id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506h",
	name: "Centralised MV",
	typeOfMechanicalVentilationOptions: "Centralised MV",
	airFlowRate: {
		amount: 12,
		unit: "litres per second",
	},
	mvhrLocation: "inside",
	productReference: "1000",
	midHeightOfAirFlowPathForExhaust: 1.5,
	orientationOfExhaust: 90,
	pitchOfExhaust: 10,
	midHeightOfAirFlowPathForIntake: 1.5,
	orientationOfIntake: 80,
	pitchOfIntake: 10,
	installedUnderApprovedScheme: true,
	measuredFanPowerAndAirFlowRateKnown: true,
	measuredFanPower: 20,
	measuredAirFlowRate: 10,
	associatedItemId: "none",
	hasAssociatedItem: false,
	pitch: 90,
	orientation: 180,
}; 

const intermittentMevData: MechanicalVentilationData = {
	id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506g",
	name: "Mechanical name 1",
	typeOfMechanicalVentilationOptions: "Intermittent MEV",
	specificFanPower: 10,
	airFlowRate: {
		amount: 12,
		unit: "litres per second",
	},
	midHeightOfAirFlowPath: 2,
	backDraughtProtectionType: "damperOnFanBody",
	airPathDiameter: 100,
	associatedItemId: "none",
	hasAssociatedItem: false,
	pitch: 90,
	orientation: 180,
};

const centralisedContinuousMevData: MechanicalVentilationData = {
	id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506g",
	name: "Mechanical name 1",
	typeOfMechanicalVentilationOptions: "Centralised continuous MEV",
	productReference: "1000",
	measuredFanPowerAndAirFlowRateKnown: true,
	measuredFanPower: 20,
	measuredAirFlowRate: 10,
	airFlowRate: {
		amount: 12,
		unit: "litres per second",
	},
	associatedItemId: "none",
	hasAssociatedItem: false,
	pitch: 90,
	orientation: 180,
	midHeightOfAirFlowPath: 2,
	installedUnderApprovedScheme: true,
};

const decentralisedContinuousMevData: MechanicalVentilationData = {
	id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506g",
	name: "Mechanical name 1",
	typeOfMechanicalVentilationOptions: "Decentralised continuous MEV",
	productReference: "1000",
	airFlowRate: {
		amount: 12,
		unit: "litres per second",
	},
	installationType: "in_ceiling",
	installationLocation: "kitchen",
	associatedItemId: "none",
	hasAssociatedItem: false,
	pitch: 90,
	orientation: 180,
	midHeightOfAirFlowPath: 2,
	installedUnderApprovedScheme: true,
};

const ductworkData: DuctworkData = {
	name: "Ducktwork 1",
	mvhrUnit: "5124f2fe-f15b-4a56-ba5a-1a7751ac506g",
	ductworkCrossSectionalShape: "circular",
	ductType: "intake",
	internalDiameterOfDuctwork: 300,
	externalDiameterOfDuctwork: 1000,
	insulationThickness: 100,
	lengthOfDuctwork: 100,
	thermalInsulationConductivityOfDuctwork: 10,
	surfaceReflectivity: true,
};

const ductworkData2: DuctworkData = {
	name: "Ducktwork 2",
	mvhrUnit: "5124f2fe-f15b-4a56-ba5a-1a7751ac506g",
	ductworkCrossSectionalShape: "rectangular",
	ductType: "intake",
	internalPerimeterOfDuctwork: 1000,
	insulationThickness: 100,
	lengthOfDuctwork: 100,
	thermalInsulationConductivityOfDuctwork: 10,
	surfaceReflectivity: true,
};

const externalWall: ExternalWallData = {
	id: "0b77e247-53c5-42b8-9dbd-83cbfc8ccccc",
	name: "External wall 1",
	pitchOption: "90",
	pitch: 90,
	orientation: 0,
	length: 20,
	height: 0.5,
	elevationalHeight: 20,
	surfaceArea: 10,
	uValue: 1,
	colour: "Intermediate",
	arealHeatCapacity: "Very light",
	massDistributionClass: "I",
};

const roof: Partial<RoofData> = {
	id: "0b77e247-53c5-42b8-9dbd-83cbfc8c1111",
	name: "Roof 1",
	pitch: 35,
	orientation: 140,
};

const ventData: VentData = {
	name: "Vent 1",
	associatedItemId: externalWall.id,
	effectiveVentilationArea: unitValue(10, millimetresSquare),
	openingRatio: 1,
	midHeightOfZone: 1,
	hasAssociatedItem: true,
};

const ventilationData: VentilationData = {
	baseHeightOfVentilationZone: 1,
	maxRequiredAirChangeRate: 1,
	ventilationZoneHeight: 1,
	dwellingEnvelopeArea: 1,
};

const airPermeabilityData: AirPermeabilityData = {
	testPressure: "Standard",
	airTightnessTestResult: 1,
};

describe("Infiltration and ventilation summary", () => {
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
		mockFetch.mockReset();
		mockBatchFetchProducts(mockFetch, "Vent Product");
	});

	afterEach(() => {
		store.$reset();
	});

	it("should contain the correct tabs for infiltration and ventilation", async () => {
		await renderSuspended(Summary);

		expect(screen.queryByRole("link", { name: "Mechanical ventilation" })).toBeDefined();
		expect(screen.queryByRole("link", { name: "Ductwork" })).toBeNull();
		expect(screen.queryByRole("link", { name: "Vents" })).toBeDefined();
		expect(screen.queryByRole("link", { name: "Natural ventilation" })).toBeDefined();
		expect(screen.queryByRole("link", { name: "Air permeability" })).toBeDefined();
		expect(screen.queryByRole("link", { name: "Combustion appliances" })).toBeNull();
	});

	it("should display the correct data for the mechanical ventilation section when vent type is MVHR", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: mvhrData },
					],
				},
			},
		});

		await renderSuspended(Summary);
		const expectedResult = {
			"Name": "Mechanical name 1",
			"Type of mechanical ventilation": "MVHR",
			"Design air flow rate": `12 ${litrePerSecond.suffix}`,
			"MVHR location": "Inside",
			"Product reference": "1000",
			"Product name": "Vent Product",
			"Measured fan power": `20 ${watt.suffix}`,
			"Measured air flow rate": `10 ${litrePerSecond.suffix}`,
			"Mid-height of airflow path for intake": `1.5 ${metre.suffix}`,
			"Orientation of intake": `80 ${degrees.suffix}`,
			"Pitch of intake": `10 ${degrees.suffix}`,
			"Mid-height of airflow path for exhaust": `1.5 ${metre.suffix}`,
			"Orientation of exhaust": `90 ${degrees.suffix}`,
			"Pitch of exhaust": `10 ${degrees.suffix}`,
			"Orientation of vent": `180 ${degrees.suffix}`,
			"Pitch of vent": `90 ${degrees.suffix}`,
			"Is the vent installed under an approved installation scheme?": "Yes",
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display associated item orientation and pitch for MVHR intake and exhaust", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
				dwellingSpaceRoofs: {
					data: [{ data: roof as RoofData }],
				},
			},
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: {
							...mvhrData,
							associatedItemIdForIntake: externalWall.id,
							associatedItemIdForExhaust: roof.id,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Wall, roof or window that the intake is in": "External wall 1 (Wall)",
			"Orientation of intake": `${externalWall.orientation} ${degrees.suffix}`,
			"Pitch of intake": `${externalWall.pitch} ${degrees.suffix}`,
			"Wall, roof or window that the exhaust is in": "Roof 1 (Roof)",
			"Orientation of exhaust": `${roof.orientation} ${degrees.suffix}`,
			"Pitch of exhaust": `${roof.pitch} ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the mechanical ventilation section when vent type is Centralised MV", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: centralisedMvData },
					],
				},
			},
		});

		await renderSuspended(Summary);
		const expectedResult = {
			"Name": "Centralised MV",
			"Type of mechanical ventilation": "Centralised MV",
			"Design air flow rate": `12 ${litrePerSecond.suffix}`,
			"Centralised MV location": "Inside",
			"Product reference": "1000",
			"Product name": "Vent Product",
			"Measured fan power": `20 ${watt.suffix}`,
			"Measured air flow rate": `10 ${litrePerSecond.suffix}`,
			"Mid-height of airflow path for intake": `1.5 ${metre.suffix}`,
			"Orientation of intake": `80 ${degrees.suffix}`,
			"Pitch of intake": `10 ${degrees.suffix}`,
			"Mid-height of airflow path for exhaust": `1.5 ${metre.suffix}`,
			"Orientation of exhaust": `90 ${degrees.suffix}`,
			"Pitch of exhaust": `10 ${degrees.suffix}`,
			"Orientation of vent": `180 ${degrees.suffix}`,
			"Pitch of vent": `90 ${degrees.suffix}`,
			"Is the vent installed under an approved installation scheme?": "Yes",
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display associated item orientation and pitch for Centralised MV intake and exhaust", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
				dwellingSpaceRoofs: {
					data: [{ data: roof as RoofData }],
				},
			},
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: {
							...centralisedMvData,
							associatedItemIdForIntake: externalWall.id,
							associatedItemIdForExhaust: roof.id,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Wall, roof or window that the intake is in": "External wall 1 (Wall)",
			"Orientation of intake": `${externalWall.orientation} ${degrees.suffix}`,
			"Pitch of intake": `${externalWall.pitch} ${degrees.suffix}`,
			"Wall, roof or window that the exhaust is in": "Roof 1 (Roof)",
			"Orientation of exhaust": `${roof.orientation} ${degrees.suffix}`,
			"Pitch of exhaust": `${roof.pitch} ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the mechanical ventilation section when vent type is Intermittent MEV", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: intermittentMevData },
					],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Name": "Mechanical name 1",
			"Type of mechanical ventilation": "Intermittent MEV",
			"Specific fan power": `10 ${wattsPerLitrePerSecond.suffix}`,
			"Design air flow rate": `12 ${litrePerSecond.suffix}`,
			"Type of back draught protection": "Damper on the fan body",
			"Diameter of air path": `100 ${millimetre.suffix}`,
			"Mid-height of airflow path": `2 ${metre.suffix}`,
			"Orientation of vent": `180 ${degrees.suffix}`,
			"Pitch of vent": `90 ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should not display diameter of air path for Intermittent MEV when back draught protection is none", async () => {
		const { airPathDiameter: _, ...intermittentMevWithoutDiameter } = intermittentMevData;

		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{
							data: {
								...intermittentMevWithoutDiameter,
								backDraughtProtectionType: "none",
							},
						},
					],
				},
			},
		});

		await renderSuspended(Summary);

		const backDraughtLine = await screen.findByTestId("summary-mechanicalVentilation-type-of-back-draught-protection");
		expect(backDraughtLine.querySelector("dd")?.textContent).toBe("None of the above");
		expect(screen.queryByTestId("summary-mechanicalVentilation-diameter-of-air-path")).toBeNull();
	});

	it("should display associated item orientation and pitch for Intermittent MEV", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
			},
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: {
							...intermittentMevData,
							associatedItemId: externalWall.id,
							hasAssociatedItem: true,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Associated wall, roof or window": "External wall 1 (Wall)",
			"Orientation of vent": `${externalWall.orientation} ${degrees.suffix}`,
			"Pitch of vent": `${externalWall.pitch} ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display associated roof orientation and pitch for Intermittent MEV", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceRoofs: {
					data: [{ data: roof }],
				},
			},
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: {
							...intermittentMevData,
							associatedItemId: roof.id,
							hasAssociatedItem: true,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Associated wall, roof or window": "Roof 1 (Roof)",
			"Orientation of vent": `${roof.orientation} ${degrees.suffix}`,
			"Pitch of vent": `${roof.pitch} ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the mechanical ventilation section when vent type is Centralised continuous MEV", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: centralisedContinuousMevData },
					],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Name": "Mechanical name 1",
			"Type of mechanical ventilation": "Centralised continuous MEV",
			"Product reference": "1000",
			"Product name": "Vent Product",
			"Measured fan power": `20 ${watt.suffix}`,
			"Measured air flow rate": `10 ${litrePerSecond.suffix}`,
			"Design air flow rate": `12 ${litrePerSecond.suffix}`,
			"Orientation of vent": `180 ${degrees.suffix}`,
			"Pitch of vent": `90 ${degrees.suffix}`,
			"Mid-height of airflow path": `2 ${metre.suffix}`,
			"Is the vent installed under an approved installation scheme?": "Yes",
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display associated item orientation and pitch for Centralised continuous MEV", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
			},
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: {
							...centralisedContinuousMevData,
							associatedItemId: externalWall.id,
							hasAssociatedItem: true,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Associated wall, roof or window": "External wall 1 (Wall)",
			"Orientation of vent": `${externalWall.orientation} ${degrees.suffix}`,
			"Pitch of vent": `${externalWall.pitch} ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the mechanical ventilation section when vent type is Decentralised continuous MEV", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: decentralisedContinuousMevData },
					],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Name": "Mechanical name 1",
			"Type of mechanical ventilation": "Decentralised continuous MEV",
			"Product reference": "1000",
			"Product name": "Vent Product",
			"Design air flow rate": `12 ${litrePerSecond.suffix}`,
			"Where is the vent installed?": "In the ceiling",
			"Room where the vent is installed": "Kitchen",
			"Orientation of vent": `180 ${degrees.suffix}`,
			"Pitch of vent": `90 ${degrees.suffix}`,
			"Mid-height of airflow path": `2 ${metre.suffix}`,
			"Is the vent installed under an approved installation scheme?": "Yes",
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display associated item orientation and pitch for Decentralised continuous MEV", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
			},
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: {
							...decentralisedContinuousMevData,
							associatedItemId: externalWall.id,
							hasAssociatedItem: true,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Associated wall, roof or window": "External wall 1 (Wall)",
			"Orientation of vent": `${externalWall.orientation} ${degrees.suffix}`,
			"Pitch of vent": `${externalWall.pitch} ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-mechanicalVentilation-${hyphenate(key)}`));
			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the ductwork section if mechanical ventilation of type mvhr has been added", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: mvhrData },
					],
				},
				ductwork: {
					data: [
						{ data: ductworkData },
					],
				},
			},
		});

		await renderSuspended(Summary);
		const expectedResult = {
			"Name": "Ducktwork 1",
			"MVHR or centralised MV unit": "Mechanical name 1",
			"Duct type": "Intake",
			"Ductwork cross sectional shape": "Circular",
			"Internal diameter of ductwork": `300 ${millimetre.suffix}`,
			"External diameter of ductwork": `1000 ${millimetre.suffix}`,
			"Length of ductwork": `100 ${metre.suffix}`,
			"Insulation thickness": `100 ${millimetre.suffix}`,
			"Thermal conductivity of ductwork insulation": `10 ${wattsPerMeterKelvin.suffix}`,
			"Surface reflectivity": "Reflective",
		};

		for (const [key, value] of Object.entries(expectedResult)) {

			const lineResult = (await screen.findByTestId(`summary-ductwork-${hyphenate(key)}`));

			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the ductwork section if mechanical ventilation of type centralised mv has been added", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: { ...mvhrData, typeOfMechanicalVentilationOptions: "Centralised MV" } },
					],
				},
				ductwork: {
					data: [
						{ data: ductworkData },
					],
				},
			},
		});

		await renderSuspended(Summary);
		const expectedResult = {
			"Name": "Ducktwork 1",
			"MVHR or centralised MV unit": "Mechanical name 1",
			"Duct type": "Intake",
			"Ductwork cross sectional shape": "Circular",
			"Internal diameter of ductwork": `300 ${millimetre.suffix}`,
			"External diameter of ductwork": `1000 ${millimetre.suffix}`,
			"Length of ductwork": `100 ${metre.suffix}`,
			"Insulation thickness": `100 ${millimetre.suffix}`,
			"Thermal conductivity of ductwork insulation": `10 ${wattsPerMeterKelvin.suffix}`,
			"Surface reflectivity": "Reflective",
		};

		for (const [key, value] of Object.entries(expectedResult)) {

			const lineResult = (await screen.findByTestId(`summary-ductwork-${hyphenate(key)}`));

			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the ductwork section if cross sectional shape is rectangular", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: { ...mvhrData, typeOfMechanicalVentilationOptions: "Centralised MV" } },
					],
				},
				ductwork: {
					data: [
						{ data: ductworkData2 },
					],
				},
			},
		});

		await renderSuspended(Summary);
		const expectedResult = {
			"Name": "Ducktwork 2",
			"MVHR or centralised MV unit": "Mechanical name 1",
			"Duct type": "Intake",
			"Ductwork cross sectional shape": "Rectangular",
			"Internal perimeter of ductwork": `1000 ${millimetre.suffix}`,
			"Length of ductwork": `100 ${metre.suffix}`,
			"Insulation thickness": `100 ${millimetre.suffix}`,
			"Thermal conductivity of ductwork insulation": `10 ${wattsPerMeterKelvin.suffix}`,
			"Surface reflectivity": "Reflective",
		};

		for (const [key, value] of Object.entries(expectedResult)) {

			const lineResult = (await screen.findByTestId(`summary-ductwork-${hyphenate(key)}`));

			expect((lineResult).querySelector("dt")?.textContent).toBe(key);
			expect((lineResult).querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should not display the ductwork section when there are no mechanical ventilations created of type mvhr or centralised mv", async () => {
		const user = userEvent.setup();
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [
						{ data: mvhrData },
					],
				},
				ductwork: {
					data: [
						{ data: ductworkData },
					],
				},
			},
		});

		await renderSuspended(MechanicalVentilationOverview);
		await user.click(screen.getByTestId("mechanicalVentilation_remove_0"));
		await renderSuspended(Summary);
		expect(screen.queryByText("No ductwork added")).toBeNull();
	});

	it("should display the correct data for the vents section", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
			},
			infiltrationAndVentilation: {
				vents: {
					data: [{ data: ventData }],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			Name: "Vent 1",
			"Associated wall or window": "External wall 1 (Wall)",
			"Effective ventilation area": `10 ${millimetresSquare.suffix}`,
			"Mid height of zone": `1 ${metre.suffix}`,
			Orientation: `0 ${degrees.suffix}`,
			Pitch: `90 ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = await screen.findByTestId(
				`summary-vents-${hyphenate(key)}`,
			);
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the vents section when no associated wall is selected", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				vents: {
					data: [{
						data: {
							...ventData,
							associatedItemId: undefined,
							pitch: 90,
							orientation: 0,
							hasAssociatedItem: false,
						},
					}],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			Name: "Vent 1",
			"Associated wall or window": "-",
			"Effective ventilation area": `10 ${millimetresSquare.suffix}`,
			"Mid height of zone": `1 ${metre.suffix}`,
			Orientation: `0 ${degrees.suffix}`,
			Pitch: `90 ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = await screen.findByTestId(
				`summary-vents-${hyphenate(key)}`,
			);
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("displays the correct data for the vents section when tagged with an item which is tagged with another item", async () => {
		const externalWall: Partial<ExternalWallData> = {
			id: "0b77e247-53c5-42b8-9dbd-83cbfc8ccccc",
			name: "External wall 1",
			pitchOption: "custom",
			pitch: 66,
			orientation: 77,
		};

		const window1: Partial<WindowData> = {
			id: "0b77e247-53c5-42b8-9dbd-83cbfc8ffffff",
			name: "Window 1",
			associatedItemId: externalWall.id,
		};

		const ventData: Partial<VentData> = {
			name: "Vent 1",
			associatedItemId: window1.id,
			hasAssociatedItem: true,
		};

		store.$patch({
			dwellingFabric: {
				dwellingSpaceWindows: {
					data: [{ data: window1 }],
				},
				dwellingSpaceWalls: {
					dwellingSpaceExternalWall: {
						data: [{ data: externalWall }],
					},
				},
			},
			infiltrationAndVentilation: {
				vents: {
					data: [{ data: ventData }],
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			Name: "Vent 1",
			"Associated wall or window": "Window 1 (Window)",
			Orientation: `77 ${degrees.suffix}`,
			Pitch: `66 ${degrees.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = await screen.findByTestId(
				`summary-vents-${hyphenate(key)}`,
			);
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the ventilation section", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				naturalVentilation: {
					data: ventilationData,
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Ventilation zone height": `1 ${metre.suffix}`,
			"Dwelling envelope area": `1 ${metresSquare.suffix}`,
			"Base height of ventilation zone": `1 ${metre.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-ventilation-${hyphenate(key)}`));
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the air permeability section with smart air bricks open during air tightness test as true", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceFloors: {
					dwellingSpaceGroundFloor: {
						data: [{ data: {
							typeOfGroundFloor: "Suspended_floor",
							smartAirBricks: true,
						} as Partial<GroundFloorData>,
						}],
					},
				},
			},
			infiltrationAndVentilation: {
				airPermeability: {
					data: {
						...airPermeabilityData,
						smartAirBricksOpen: true, 
					},
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Type of infiltration pressure test": "Blower door (test pressure is 50Pa)",
			"Air tightness test result": `1 ${cubicMetrePerHourPerSquareMetre.suffix}`,
			"Were the smart air bricks open during the air tightness test?": "Yes",
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-airPermeability-${hyphenate(key)}`));
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the air permeability section with smart air bricks open during air tightness test as false", async () => {
		store.$patch({
			dwellingFabric: {
				dwellingSpaceFloors: {
					dwellingSpaceGroundFloor: {
						data: [{ data: {
							typeOfGroundFloor: "Suspended_floor",
							smartAirBricks: true,
						} as Partial<GroundFloorData>,
						}],
					},
				},
			},
			infiltrationAndVentilation: {
				airPermeability: {
					data: {
						...airPermeabilityData,
						smartAirBricksOpen: false, 
					},
				},
			},
		});
		await renderSuspended(Summary);

		const expectedResult = {
			"Type of infiltration pressure test": "Blower door (test pressure is 50Pa)",
			"Air tightness test result": `1 ${cubicMetrePerHourPerSquareMetre.suffix}`,
			"Were the smart air bricks open during the air tightness test?": "No",
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-airPermeability-${hyphenate(key)}`));
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});

	it("should display the correct data for the air permeability section if there are no smart air bricks at all", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				airPermeability: {
					data: airPermeabilityData,
				},
			},
		});

		await renderSuspended(Summary);

		const expectedResult = {
			"Type of infiltration pressure test": "Blower door (test pressure is 50Pa)",
			"Air tightness test result": `1 ${cubicMetrePerHourPerSquareMetre.suffix}`,
		};

		for (const [key, value] of Object.entries(expectedResult)) {
			const lineResult = (await screen.findByTestId(`summary-airPermeability-${hyphenate(key)}`));
			expect(lineResult.querySelector("dt")?.textContent).toBe(key);
			expect(lineResult.querySelector("dd")?.textContent).toBe(value);
		}
	});
});
