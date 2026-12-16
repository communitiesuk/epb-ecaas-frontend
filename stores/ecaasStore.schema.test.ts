import { windowDataZod, type EcaasForm, type EcaasFormList, wetDistributionSystemSchema, mechanicalVentilationDataZod } from "./ecaasStore.schema";
import type { WetDistributionSystemData } from "#imports";

describe("windowData Zod schema", () => {
	it("correctly validates a valid window shape with one openable part", () => {
		const windowFormData: WindowData = {
			id: "80fd1ffe-a83a-4d95-bd2c-ad8fdc37b321",
			name: "bedroom window",
			associatedItemId: "c9ec4b19-5ed9-4d13-8d88-1f284294ac43",
			height: 2,
			width: 2,
			uValue: 0.1,
			securityRisk: true,
			solarTransmittance: 0.2,
			elevationalHeight: 1,
			numberOpenableParts: "1",
			curtainsOrBlinds: true,
			treatmentControls: "manual",
			treatmentType: "curtains",
			thermalResistivityIncrease: 1,
			solarTransmittanceReduction: 0.1,
			openableParts: [
				{
					midHeight: 1,
					freeAreaHeight: 1,
					maximumOpenableArea: 1,
				},
			],
			openingToFrameRatio: 0.8,
			hasShading: false,
		};
		expect(
			() => {
				windowDataZod.parse(windowFormData);
			},
		).not.toThrow();
	});

	it("correctly does not validate a invalid window shape with four openable parts", () => {
		const windowFormData = {
			id: "80fd1ffe-a83a-4d95-bd2c-ad8fdc37b321",
			name: "bedroom window",
			pitch: 90,
			orientation: 90,
			height: 2,
			width: 2,
			uValue: 0.1,
			securityRisk: true,
			solarTransmittance: 0.2,
			elevationalHeight: 1,
			midHeight: 2,
			numberOpenableParts: "4",
			overhangDepth: 0.5,
			overhangDistance: 0.5,
			sideFinRightDepth: 0.25,
			sideFinRightDistance: 1,
			sideFinLeftDepth: 0.25,
			sideFinLeftDistance: 1,
			curtainsOrBlinds: true,
			treatmentType: "curtains",
			thermalResistivityIncrease: 1,
			solarTransmittanceReduction: 0.1,
			midHeightOpenablePart1: 1,
			openingToFrameRatio: 0.8,
			maximumOpenableArea: 1,
		};
		expect(
			() => {
				windowDataZod.parse(windowFormData);
			},
		).toThrow();
	});

	it("correctly does not validate a invalid window shape with one openable part and an overhang depth missing", () => {
		const windowFormData = {
			id: "80fd1ffe-a83a-4d95-bd2c-ad8fdc37b321",
			name: "bedroom window",
			pitch: 90,
			orientation: 90,
			surfaceArea: 4,
			height: 2,
			width: 2,
			uValue: 0.1,
			securityRisk: true,
			solarTransmittance: 0.2,
			elevationalHeight: 1,
			midHeight: 2,
			numberOpenableParts: "1",
			overhangDistance: 0.5,
			sideFinRightDepth: 0.25,
			sideFinRightDistance: 1,
			sideFinLeftDepth: 0.25,
			sideFinLeftDistance: 1,
			curtainsOrBlinds: true,
			treatmentType: "curtains",
			thermalResistivityIncrease: 1,
			solarTransmittanceReduction: 0.1,
			midHeightOpenablePart1: 1,
			openingToFrameRatio: 0.8,
			maximumOpenableArea: 1,
		};
		expect(
			() => {
				windowDataZod.parse(windowFormData);
			},
		).toThrow();
	});
});

describe("ECaaS form types", () => {
	test("check an EcaasFormList is assignable to EcaasForm", () => {
		expectTypeOf<EcaasFormList<unknown>>().toExtend<EcaasForm<unknown>>();
	});

	type DuckType = {
		beakSize: number,
		quackVolume: number,
		feet: "webbed"
	};

	test("check an EcaasForm with no second generic parameter declares incomplete data partial", () => {
		type ExpectedDuckTypeForm = {
			data: {
				beakSize: number;
				quackVolume: number;
				feet: "webbed";
			};
			complete: true;
		} | {
			data: {
				beakSize?: number | undefined;
				quackVolume?: number | undefined;
				feet?: "webbed" | undefined;
			};
			complete?: false;
		};
		expectTypeOf<EcaasForm<DuckType>>().toExtend<ExpectedDuckTypeForm>();
	});

	test("check an EcaasForm with second generic parameter set to some keys declares incomplete data partial except for those keys", () => {
		type ExpectedDuckTypeFormWithBeakSizeRequired = {
			data: {
				beakSize: number;
				quackVolume: number;
				feet: "webbed";
			};
			complete: true;
		} | {
			data: {
				beakSize: number;
				quackVolume?: number;
				feet?: "webbed";
			};
			complete?: false;
		};
		expectTypeOf<EcaasForm<DuckType, "beakSize">>().branded.toEqualTypeOf<ExpectedDuckTypeFormWithBeakSizeRequired>();
	});
});

describe("wetDistributionSystem Zod schema", () => {
	const wetDistribution: WetDistributionSystemData = {
		id: "0b77e247-53c5-42b8-9dbd-83cbfc8c8a9f",
		name: "Wet Distribution 1",
		heatSource: "heat-pump-id",
		ecoDesignControllerClass: "2",
		designFlowTemp: 55,
		minFlowTemp: 45,
		maxOutdoorTemp: 33,
		minOutdoorTemp: 2,
		designTempDiffAcrossEmitters: 10,
		hasVariableFlowRate: false,
		designFlowRate: 100,
		percentageRecirculated: 20,
		typeOfHeatEmitter: "wetDistributionSystem",
		emitters: [],
	};

	it("accepts a design flow temperature within range", () => {
		expect(
			() => {
				wetDistributionSystemSchema.parse(wetDistribution);
			},
		).not.toThrow();
	});

	it.each([7, 121])("rejects a design flow temperature of %s", (designFlowTemp) => {
		expect(
			() => {
				wetDistributionSystemSchema.parse({ ...wetDistribution, designFlowTemp });
			},
		).toThrow();
	});
});
describe("Intermittent MEV Zod schema", () => {
	const baseIntermittentMev = {
		id: "5124f2fe-f15b-4a56-ba5a-1a7751ac506f",
		name: "Bathroom fan",
		typeOfMechanicalVentilationOptions: "Intermittent MEV",
		airFlowRate: { amount: 15, unit: "litres per second" },
		specificFanPower: 1.5,
		midHeightOfAirFlowPath: 1.5,
		hasAssociatedItem: false,
		pitch: 90,
		orientation: 0,
	};

	it("accepts back draught protection with a diameter", () => {
		const data = { ...baseIntermittentMev, backDraughtProtectionType: "damperOnFanBody", airPathDiameter: 100 };
		expect(mechanicalVentilationDataZod.safeParse(data).success).toBe(true);
	});

	it("accepts 'none' back draught protection without a diameter", () => {
		const data = { ...baseIntermittentMev, backDraughtProtectionType: "none" };
		expect(mechanicalVentilationDataZod.safeParse(data).success).toBe(true);
	});

	it("rejects missing back draught protection", () => {
		expect(mechanicalVentilationDataZod.safeParse(baseIntermittentMev).success).toBe(false);
	});

	it("rejects a diameter that isn't 100 or 150", () => {
		const data = { ...baseIntermittentMev, backDraughtProtectionType: "both", airPathDiameter: 125 };
		expect(mechanicalVentilationDataZod.safeParse(data).success).toBe(false);
	});
});
