import { mockNuxtImport, renderSuspended } from "@nuxt/test-utils/runtime";
import { userEvent } from "@testing-library/user-event";
import { screen } from "@testing-library/vue";
import { v4 as uuidv4 } from "uuid";
import { unitValue } from "~/utils/units";
import { litrePerSecond } from "~/utils/units/flowRate";
import MechanicalVentilationForm from "./[mechanical]/index.vue";

vi.mock("uuid");

const navigateToMock = vi.hoisted(() => vi.fn());

describe("mechanical ventilation form", () => {
	const user = userEvent.setup();
	let store: ReturnType<typeof useEcaasStore>;

	beforeEach(() => {
		store = useEcaasStore();
	});

	const mechanicalVentilation1: Partial<MechanicalVentilationData> = {
		id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506f",
		name: "Mechanical name 1",
		typeOfMechanicalVentilationOptions: "MVHR",
		measuredFanPowerAndAirFlowRateKnown: true,
		measuredFanPower: 40,
		measuredAirFlowRate: 10,
		airFlowRate: unitValue(12, litrePerSecond),
		mvhrLocation: "inside",
		associatedItemId: "none",
		orientation: 45,
		pitch: 90,
		associatedItemIdForIntake: "none",
		associatedItemIdForExhaust: "none",
		installedUnderApprovedScheme: true,
		midHeightOfAirFlowPathForExhaust: 1.5,
		orientationOfExhaust: 90,
		pitchOfExhaust: 30,
		midHeightOfAirFlowPathForIntake: 1.5,
		orientationOfIntake: 80,
		pitchOfIntake: 10,
	};

	const centralisedMV: Partial<MechanicalVentilationData> = {
		id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506p",
		name: "Centralised MV",
		typeOfMechanicalVentilationOptions: "Centralised MV",
		measuredFanPowerAndAirFlowRateKnown: true,
		measuredFanPower: 40,
		measuredAirFlowRate: 10,
		airFlowRate: unitValue(12, litrePerSecond),
		mvhrLocation: "inside",
		associatedItemId: "none",
		orientation: 45,
		pitch: 90,
		associatedItemIdForIntake: "none",
		associatedItemIdForExhaust: "none",
		installedUnderApprovedScheme: true,
		midHeightOfAirFlowPathForExhaust: 1.5,
		orientationOfExhaust: 90,
		pitchOfExhaust: 30,
		midHeightOfAirFlowPathForIntake: 1.5,
		orientationOfIntake: 80,
		pitchOfIntake: 10,
	};

	const mechanicalVentilation2: Partial<MechanicalVentilationData> = {
		id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506f",
		name: "Mechanical name 2",
		typeOfMechanicalVentilationOptions: "Intermittent MEV",
		airFlowRate: unitValue(14, litrePerSecond),
		specificFanPower: 40,
		pitch: 90,
		orientation: 90,
		midHeightOfAirFlowPath: 2,
	};

	const mechanicalVentilation3: Partial<MechanicalVentilationData> = {
		id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506f",
		name: "Mechanical name 3",
		typeOfMechanicalVentilationOptions: "Centralised continuous MEV",
		measuredFanPowerAndAirFlowRateKnown: true,
		measuredFanPower: 20,
		measuredAirFlowRate: 12,
		airFlowRate: unitValue(14, litrePerSecond),
		pitch: 90,
		orientation: 90,
		midHeightOfAirFlowPath: 2,
		installedUnderApprovedScheme: true,
	};

	const mechanicalVentilation4: Partial<MechanicalVentilationData> = {
		id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506f",
		name: "Mechanical name 4",
		typeOfMechanicalVentilationOptions: "Decentralised continuous MEV",
		installationType: "in_ceiling",
		installationLocation: "kitchen",
		airFlowRate: unitValue(14, litrePerSecond),
		pitch: 90,
		orientation: 90,
		midHeightOfAirFlowPath: 2,
		installedUnderApprovedScheme: true,
	};

	mockNuxtImport("navigateTo", () => {
		return navigateToMock;
	});

	afterEach(() => {
		store.$reset();
	});

	test("data is saved to store state when form is valid and typeOfMechanicalVentilationOptions is MVHR", async () => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Mechanical name 1");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_MVHR"),
		);
		await user.click(screen.getByTestId("measuredFanPowerAndAirFlowRateKnown_yes"));
		await user.type(screen.getByTestId("measuredFanPower"), "40");
		await user.type(screen.getByTestId("measuredAirFlowRate"), "10");
		await user.type(screen.getByTestId("airFlowRate"), "12");
		await user.click(screen.getByTestId("mvhrLocation_inside"));
		await user.click(screen.getByTestId("associatedItemId_none"));
		await user.type(screen.getByTestId("orientation"), "45");
		await user.type(screen.getByTestId("pitch"), "90");
		await user.click(screen.getByTestId("associatedItemIdForIntake_none"));
		await user.click(screen.getByTestId("associatedItemIdForExhaust_none"));
		await user.click(screen.getByTestId("installedUnderApprovedScheme_yes"));
		await user.type(screen.getByTestId("midHeightOfAirFlowPathForIntake"), "1.5");
		await user.type(screen.getByTestId("orientationOfIntake"), "80");
		await user.type(screen.getByTestId("pitchOfIntake"), "10");
		await user.type(screen.getByTestId("midHeightOfAirFlowPathForExhaust"), "1.5");
		await user.type(screen.getByTestId("orientationOfExhaust"), "90");
		await user.type(screen.getByTestId("pitchOfExhaust"), "30");
		await user.tab();

		const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
		expect(data[0]?.data).toEqual(expect.objectContaining(mechanicalVentilation1));
	});

	test("MVHR location label is displayed if type of mechanical ventilation selected is MVHR", async() => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "MVHR");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_MVHR"),
		);

		expect(screen.getByText("MVHR location")).toBeDefined();
		expect(screen.queryByText("Centralised MV location")).toBeNull();
	});

	test("MVHR location hint text is displayed if type of mechanical ventilation selected is MVHR", async() => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "MVHR");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_MVHR"),
		);

		expect(screen.getByText("Select whether the MVHR unit is located inside or outside the thermal envelope")).toBeDefined();
		expect(screen.queryByText("Select whether the centralised MV unit is located inside or outside the thermal envelope")).toBeNull();
	});

	test("back draught protection question is displayed when type of mechanical ventilation is Intermittent MEV", async () => {
		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"),
		);

		expect(screen.getByText("Type of back draught protection")).toBeDefined();
		expect(screen.getByTestId("backDraughtProtectionType_damperOnFanBody")).toBeDefined();
		expect(screen.getByTestId("backDraughtProtectionType_flapOrCowlOnOutsideTerminal")).toBeDefined();
		expect(screen.getByTestId("backDraughtProtectionType_both")).toBeDefined();
		expect(screen.getByTestId("backDraughtProtectionType_none")).toBeDefined();
	});

	test("back draught protection question is not displayed when type of mechanical ventilation is MVHR", async () => {
		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_MVHR"),
		);

		expect(screen.queryByText("Type of back draught protection")).toBeNull();
	});

	describe("diameter of air path", () => {
		const renderIntermittentMev = async () => {
			await renderSuspended(MechanicalVentilationForm, {
				route: {
					params: { mechanical: "create" },
				},
			});

			await user.click(
				screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"),
			);
		};

		test("is not displayed before back draught protection is selected", async () => {
			await renderIntermittentMev();

			expect(screen.queryByText("Diameter of air path")).toBeNull();
		});

		test.each([
			"damperOnFanBody",
			"flapOrCowlOnOutsideTerminal",
			"both",
		])("is displayed when back draught protection is %s", async (backDraughtProtectionType) => {
			await renderIntermittentMev();
			await user.click(screen.getByTestId(`backDraughtProtectionType_${backDraughtProtectionType}`));

			expect(screen.getByText("Diameter of air path")).toBeDefined();
			expect(screen.getByTestId("airPathDiameter_100")).toBeDefined();
			expect(screen.getByTestId("airPathDiameter_150")).toBeDefined();
		});

		test("is not displayed when back draught protection is none", async () => {
			await renderIntermittentMev();
			await user.click(screen.getByTestId("backDraughtProtectionType_none"));

			expect(screen.queryByText("Diameter of air path")).toBeNull();
		});

		test("displays help with this input guidance", async () => {
			await renderIntermittentMev();
			await user.click(screen.getByTestId("backDraughtProtectionType_damperOnFanBody"));

			expect(screen.getByText("To measure the diameter, measure the outside diameter of the spigot where the duct connects to the fan.")).toBeDefined();
			expect(screen.getByText("If the size is not 100 mm or 150 mm, pick the closest size.")).toBeDefined();
		});

		test("is displayed after mid-height of airflow path", async () => {
			await renderIntermittentMev();
			await user.click(screen.getByTestId("backDraughtProtectionType_damperOnFanBody"));

			const midHeight = screen.getByTestId("midHeightOfAirFlowPath");
			const diameter = screen.getByTestId("airPathDiameter");

			expect(midHeight.compareDocumentPosition(diameter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		});

		test("saves selected diameter to store as a number", async () => {
			await renderIntermittentMev();
			await user.type(screen.getByTestId("name"), "Bathroom fan");
			await user.click(screen.getByTestId("backDraughtProtectionType_damperOnFanBody"));
			await user.click(screen.getByTestId("airPathDiameter_150"));
			await user.tab();

			const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
			expect(data[0]?.data).toEqual(expect.objectContaining({
				backDraughtProtectionType: "damperOnFanBody",
				airPathDiameter: 150,
			}));
		});
	});

	describe("saving Intermittent MEV with back draught protection", () => {
		const fillInIntermittentMevForm = async () => {
			await renderSuspended(MechanicalVentilationForm, {
				route: {
					params: { mechanical: "create" },
				},
			});

			await user.type(screen.getByTestId("name"), "Bathroom fan");
			await user.click(screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"));
			await user.type(screen.getByTestId("specificFanPower"), "40");
			await user.type(screen.getByTestId("airFlowRate"), "14");
			await user.type(screen.getByTestId("orientation"), "90");
			await user.type(screen.getByTestId("pitch"), "90");
			await user.type(screen.getByTestId("midHeightOfAirFlowPath"), "2");
		};

		beforeEach(() => {
			vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);
		});

		test("saves back draught protection and diameter when marked as complete", async () => {
			await fillInIntermittentMevForm();
			await user.click(screen.getByTestId("backDraughtProtectionType_flapOrCowlOnOutsideTerminal"));
			await user.click(screen.getByTestId("airPathDiameter_150"));
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
			expect(data[0]?.complete).toBe(true);
			expect(data[0]?.data).toEqual(expect.objectContaining({
				backDraughtProtectionType: "flapOrCowlOnOutsideTerminal",
				airPathDiameter: 150,
			}));
		});

		test("does not save a diameter when back draught protection is none", async () => {
			await fillInIntermittentMevForm();
			await user.click(screen.getByTestId("backDraughtProtectionType_none"));
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
			expect(data[0]?.complete).toBe(true);
			expect(data[0]?.data).toEqual(expect.objectContaining({ backDraughtProtectionType: "none" }));
			expect(data[0]?.data).not.toHaveProperty("airPathDiameter");
		});

		test("removes a previously selected diameter when back draught protection is changed to none", async () => {
			await fillInIntermittentMevForm();
			await user.click(screen.getByTestId("backDraughtProtectionType_damperOnFanBody"));
			await user.click(screen.getByTestId("airPathDiameter_150"));
			await user.click(screen.getByTestId("backDraughtProtectionType_none"));
			await user.click(screen.getByTestId("saveAndComplete"));

			const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
			expect(data[0]?.complete).toBe(true);
			expect(data[0]?.data).not.toHaveProperty("airPathDiameter");
		});

		test("shows required errors for back draught protection and diameter", async () => {
			await renderSuspended(MechanicalVentilationForm);

			await user.click(screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"));
			await user.click(screen.getByTestId("saveAndComplete"));
			expect(screen.getByTestId("backDraughtProtectionType_error")).toBeDefined();

			await user.click(screen.getByTestId("backDraughtProtectionType_both"));
			await user.click(screen.getByTestId("saveAndComplete"));
			expect(screen.getByTestId("airPathDiameter_error")).toBeDefined();
		});
	});

	test("data is saved to store state when form is valid and typeOfMechanicalVentilationOptions is Centralised MV", async () => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506p" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Centralised MV");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Centralised_MV"),
		);
		await user.click(screen.getByTestId("measuredFanPowerAndAirFlowRateKnown_yes"));
		await user.type(screen.getByTestId("measuredFanPower"), "40");
		await user.type(screen.getByTestId("measuredAirFlowRate"), "10");
		await user.type(screen.getByTestId("airFlowRate"), "12");
		await user.click(screen.getByTestId("mvhrLocation_inside"));
		await user.click(screen.getByTestId("associatedItemId_none"));
		await user.type(screen.getByTestId("orientation"), "45");
		await user.type(screen.getByTestId("pitch"), "90");
		await user.click(screen.getByTestId("associatedItemIdForIntake_none"));
		await user.click(screen.getByTestId("associatedItemIdForExhaust_none"));
		await user.click(screen.getByTestId("installedUnderApprovedScheme_yes"));
		await user.type(screen.getByTestId("midHeightOfAirFlowPathForIntake"), "1.5");
		await user.type(screen.getByTestId("orientationOfIntake"), "80");
		await user.type(screen.getByTestId("pitchOfIntake"), "10");
		await user.type(screen.getByTestId("midHeightOfAirFlowPathForExhaust"), "1.5");
		await user.type(screen.getByTestId("orientationOfExhaust"), "90");
		await user.type(screen.getByTestId("pitchOfExhaust"), "30");
		await user.tab();

		const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
		expect(data[0]?.data).toEqual(expect.objectContaining(centralisedMV));
	});

	test("Centralised MV location label is displayed if type of mechanical ventilation selected is Centralised MV", async() => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506p" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Centralised MV");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Centralised_MV"),
		);

		expect(screen.getByText("Centralised MV location")).toBeDefined();
		expect(screen.queryByText("MVHR location")).toBeNull();
	});

	test("Centralised MV location hint text is displayed if type of mechanical ventilation selected is Centralised MV", async() => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506p" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Centralised MV");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Centralised_MV"),
		);

		expect(screen.getByText("Select whether the Centralised MV unit is located inside or outside the thermal envelope")).toBeDefined();
		expect(screen.queryByText("Select whether the MVHR unit is located inside or outside the thermal envelope")).toBeNull();
	});

	test("data is saved to store state when form is valid and typeOfMechanicalVentilationOptions is Intermittent MEV", async () => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Mechanical name 2");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"),
		);
		await user.type(screen.getByTestId("specificFanPower"), "40");
		await user.type(screen.getByTestId("airFlowRate"), "14");
		await user.type(screen.getByTestId("orientation"), "90");
		await user.type(screen.getByTestId("pitch"), "90");
		await user.type(screen.getByTestId("midHeightOfAirFlowPath"), "2");
		await user.tab();

		const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
		expect(data[0]?.data).toEqual(expect.objectContaining(mechanicalVentilation2));
	});

	test("data is saved to store state when form is valid and typeOfMechanicalVentilationOptions is Centralised continuous MEV", async () => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Mechanical name 3");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Centralised_continuous_MEV"),
		);
		await user.click(screen.getByTestId("measuredFanPowerAndAirFlowRateKnown_yes"));
		await user.type(screen.getByTestId("measuredFanPower"), "20");
		await user.type(screen.getByTestId("measuredAirFlowRate"), "12");
		await user.type(screen.getByTestId("airFlowRate"), "14");
		await user.type(screen.getByTestId("orientation"), "90");
		await user.type(screen.getByTestId("pitch"), "90");
		await user.type(screen.getByTestId("midHeightOfAirFlowPath"), "2");
		await user.click(screen.getByTestId("installedUnderApprovedScheme_yes"));
		await user.tab();

		const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
		expect(data[0]?.data).toEqual(expect.objectContaining(mechanicalVentilation3));
	});

	test("data is saved to store state when form is valid and typeOfMechanicalVentilationOptions is Decentralised continuous MEV", async () => {
		vi.mocked(uuidv4).mockReturnValue("5124f2fe-f15b-4a56-ba5a-1a7751ac506f" as unknown as Buffer);

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.type(screen.getByTestId("name"), "Mechanical name 4");
		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Decentralised_continuous_MEV"),
		);
		await user.type(screen.getByTestId("airFlowRate"), "14");
		await user.click(screen.getByTestId("installationType_in_ceiling"));
		await user.click(screen.getByTestId("installationLocation_kitchen"));
		await user.type(screen.getByTestId("orientation"), "90");
		await user.type(screen.getByTestId("pitch"), "90");
		await user.type(screen.getByTestId("midHeightOfAirFlowPath"), "2");
		await user.click(screen.getByTestId("installedUnderApprovedScheme_yes"));
		await user.tab();

		const { data } = store.infiltrationAndVentilation.mechanicalVentilation;
		expect(data[0]?.data).toEqual(expect.objectContaining(mechanicalVentilation4));
	});

	test("data is saved to correct object in store state when form is valid", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: mechanicalVentilation1,
					}, {
						data: mechanicalVentilation2,
					}],
				},
			},
		});

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "1" },
			},
		});

		await user.tab();
		await user.clear(screen.getByTestId("name"));
		await user.type(screen.getByTestId("name"), "new name");
		await user.tab();
		await user.click(screen.getByTestId("saveAndComplete"));

		const { data } = store.infiltrationAndVentilation.mechanicalVentilation;

		expect(data[0]?.data).toEqual(mechanicalVentilation1);
		expect(data[1]?.data.name).toBe("new name");
	});

	test("form is prepopulated when data exists in state", async () => {
		store.$patch({
			infiltrationAndVentilation: {
				mechanicalVentilation: {
					data: [{
						data: mechanicalVentilation1,
					}],
				},
			},
		});

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "0" },
			},
		});

		expect(
			((await screen.findByTestId<HTMLInputElement>("name"))).value,
		).toBe("Mechanical name 1");
		expect(
			(
				(await screen.findByTestId<HTMLInputElement>(
					"typeOfMechanicalVentilationOptions_MVHR",
				))
			).checked,
		).toBe(true);
		expect(
			(await screen.findByTestId<HTMLInputElement>("measuredFanPowerAndAirFlowRateKnown_yes")).checked,
		).toBe(true);
		expect(
			((await screen.findByTestId<HTMLInputElement>("measuredFanPower"))).value,
		).toBe("40");
		expect(
			((await screen.findByTestId<HTMLInputElement>("measuredAirFlowRate"))).value,
		).toBe("10");
		expect(
			((await screen.findByTestId<HTMLInputElement>("airFlowRate"))).value,
		).toBe("12");
		expect(
			((await screen.findByTestId<HTMLInputElement>("mvhrLocation_inside")))
				.checked,
		).toBe(true);
		expect(
			(await screen.findByTestId<HTMLInputElement>("associatedItemId_none")).checked,
		).toBe(true);
		expect(
			((await screen.findByTestId<HTMLInputElement>("orientation"))).value,
		).toBe("45");
		expect(
			((await screen.findByTestId<HTMLInputElement>("pitch"))).value,
		).toBe("90");
		expect(
			(await screen.findByTestId<HTMLInputElement>("associatedItemIdForIntake_none")).checked,
		).toBe(true);
		expect(
			(await screen.findByTestId<HTMLInputElement>("associatedItemIdForExhaust_none")).checked,
		).toBe(true);
		expect(
			(await screen.findByTestId<HTMLInputElement>("installedUnderApprovedScheme_yes")).checked,
		).toBe(true);
		expect(
			((await screen.findByTestId<HTMLInputElement>("midHeightOfAirFlowPathForIntake"))).value,
		).toBe("1.5");
		expect(
			((await screen.findByTestId<HTMLInputElement>("orientationOfIntake"))).value,
		).toBe("80");
		expect(
			((await screen.findByTestId<HTMLInputElement>("pitchOfIntake"))).value,
		).toBe("10");
		expect(
			((await screen.findByTestId<HTMLInputElement>("midHeightOfAirFlowPathForExhaust"))).value,
		).toBe("1.5");
		expect(
			((await screen.findByTestId<HTMLInputElement>("orientationOfExhaust"))).value,
		).toBe("90");
		expect(
			((await screen.findByTestId<HTMLInputElement>("pitchOfExhaust"))).value,
		).toBe("30");
	});

	test("required error messages are displayed when empty form is submitted", async () => {
		await renderSuspended(MechanicalVentilationForm);

		await user.click(screen.getByTestId("saveAndComplete"));

		const initialErrorIds: string[] = [
			"name_error",
			"typeOfMechanicalVentilationOptions_error",
			"airFlowRate_error",
		];

		for (const error of initialErrorIds) {
			expect(screen.getByTestId(error)).toBeDefined();
		}
	});

	test("required error messages are displayed when typeOfMechanicalVentilationOptions is MVHR", async () => {
		await renderSuspended(MechanicalVentilationForm);

		const mvhrErrorIds: string[] = [
			"selectMvhr_error",
			"measuredFanPowerAndAirFlowRateKnown_error",
			"mvhrLocation_error",
			"associatedItemId_error",
			"associatedItemIdForIntake_error",
			"associatedItemIdForExhaust_error",
			"installedUnderApprovedScheme_error",
			"midHeightOfAirFlowPathForIntake_error",
			"midHeightOfAirFlowPathForExhaust_error",
		];

		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_MVHR"),
		);
		await user.click(screen.getByTestId("saveAndComplete"));

		for (const error of mvhrErrorIds) {
			const mhvrErrors = screen.getByTestId(error);
			expect(mhvrErrors).toBeDefined();
		}
	});

	test("orientation and pitch errors are displayed for intake and exhaust when associated items are none", async () => {
		await renderSuspended(MechanicalVentilationForm);

		await user.click(screen.getByTestId("typeOfMechanicalVentilationOptions_MVHR"));
		await user.click(screen.getByTestId("associatedItemId_none"));
		await user.click(screen.getByTestId("associatedItemIdForIntake_none"));
		await user.click(screen.getByTestId("associatedItemIdForExhaust_none"));
		await user.click(screen.getByTestId("saveAndComplete"));

		const mvhrManualPitchAndOrientationErrors: string[] = [
			"orientation_error",
			"pitch_error",
			"orientationOfIntake_error",
			"pitchOfIntake_error",
			"orientationOfExhaust_error",
			"pitchOfExhaust_error",
		];

		for (const error of mvhrManualPitchAndOrientationErrors) {
			expect(screen.getByTestId(error)).toBeDefined();
		}

		expect(screen.queryByTestId("associatedItemId_error")).toBeNull();
		expect(screen.queryByTestId("associatedItemIdForIntake_error")).toBeNull();
		expect(screen.queryByTestId("associatedItemIdForExhaust_error")).toBeNull();
	});

	test("required error messages are displayed when typeOfMechanicalVentilationOptions is Intermittent MEV", async () => {
		await renderSuspended(MechanicalVentilationForm);

		const intermittentMevErrorIds: string[] = [
			"specificFanPower_error",
			"midHeightOfAirFlowPath_error",
		];

		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"),
		);
		await user.click(screen.getByTestId("saveAndComplete"));

		for (const error of intermittentMevErrorIds) {
			const mhvrErrors = screen.getByTestId(error);
			expect(mhvrErrors).toBeDefined();
		}
	});

	test("required error messages are displayed when typeOfMechanicalVentilationOptions is Centralised continuous MEV", async () => {
		await renderSuspended(MechanicalVentilationForm);

		const centralisedContinuousMevErrorIds: string[] = [
			"selectCentralisedContinuousMev_error",
			"measuredFanPowerAndAirFlowRateKnown_error",
			"midHeightOfAirFlowPath_error",
			"installedUnderApprovedScheme_error",
		];

		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Centralised_continuous_MEV"),
		);
		await user.click(screen.getByTestId("saveAndComplete"));

		for (const error of centralisedContinuousMevErrorIds) {
			const mhvrErrors = screen.getByTestId(error);
			expect(mhvrErrors).toBeDefined();
		}
	});

	test("required error messages are displayed when typeOfMechanicalVentilationOptions is Decentralised continuous MEV", async () => {
		await renderSuspended(MechanicalVentilationForm);

		const decentralisedContinuousMevErrorIds: string[] = [
			"selectDecentralisedContinuousMev_error",
			"installationType_error",
			"installationLocation_error",
			"midHeightOfAirFlowPath_error",
			"installedUnderApprovedScheme_error",
		];

		await user.click(
			screen.getByTestId("typeOfMechanicalVentilationOptions_Decentralised_continuous_MEV"),
		);
		await user.click(screen.getByTestId("saveAndComplete"));

		for (const error of decentralisedContinuousMevErrorIds) {
			const mhvrErrors = screen.getByTestId(error);
			expect(mhvrErrors).toBeDefined();
		}
	});

	test("error summary is displayed when an invalid form in submitted", async () => {
		await renderSuspended(MechanicalVentilationForm);

		await user.click(screen.getByTestId("saveAndComplete"));

		expect(
			await screen.findByTestId("mechanicalVentilationErrorSummary"),
		).toBeDefined();
	});

	test("renders external glazed door as an associated item option", async () => {
		const externalGlazedDoor: Partial<ExternalGlazedDoorData> = {
			id: "0b77e247-53c5-42b8-9dbd-83cbfc8abcde",
			name: "External glazed door 1",
		};

		store.$patch({
			dwellingFabric: {
				dwellingSpaceDoors: {
					dwellingSpaceExternalGlazedDoor: {
						data: [{ data: externalGlazedDoor }],
					},
				},
			},
		});

		await renderSuspended(MechanicalVentilationForm, {
			route: {
				params: { mechanical: "create" },
			},
		});

		await user.click(screen.getByTestId("typeOfMechanicalVentilationOptions_Intermittent_MEV"));

		expect(await screen.findByTestId(`associatedItemId_${externalGlazedDoor.id}`)).toBeDefined();
	});
});
