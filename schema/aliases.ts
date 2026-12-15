import type { Simplify } from "type-fest";
import type { SchemaFhsInputSchema, SchemaTank } from "./generated/types.gen";

// Names for parts of the generated API schema types.
// The raw upstream schema defines most shapes inline, so hey-api/openapi-ts only names a few of them; these recreate the
// names the hand-written type-gen schema used to give us.

// Building blocks (not exported)
type Zone = SchemaFhsInputSchema["Zone"][string];
type AnyHeatSourceWet = NonNullable<SchemaFhsInputSchema["HeatSourceWet"]>[string];
type AnySpaceHeatSystem = SchemaFhsInputSchema["SpaceHeatSystem"][string];
type AnyThermalBridge = Zone["ThermalBridging"][string];
type ExternalConditions = SchemaFhsInputSchema["ExternalConditions"];
type HotWaterDemand = Required<SchemaFhsInputSchema["HotWaterDemand"]>;
type OnSiteGeneration = NonNullable<SchemaFhsInputSchema["OnSiteGeneration"]>[string];

// General
export type SchemaBuildType = SchemaFhsInputSchema["General"]["build_type"];

// Shading 
export type SchemaShadingSegment = ExternalConditions["shading_segments"][number];
export type SchemaShadingObject = NonNullable<SchemaShadingSegment["shading"]>[number];
export type SchemaShadingObjectType = SchemaShadingObject["type"];
export type SchemaApplianceType = keyof SchemaFhsInputSchema["Appliances"];

// Energy supply 
export type SchemaFuelType = SchemaFhsInputSchema["EnergySupply"][string]["fuel"];
export type SchemaEnergySupplyElectricity = SchemaFhsInputSchema["EnergySupply"]["mains elec"];
export type SchemaElectricBattery = NonNullable<SchemaEnergySupplyElectricity["ElectricBattery"]>;
export type SchemaBatteryLocation = SchemaElectricBattery["battery_location"];
export type SchemaInverterType = OnSiteGeneration["inverter_type"];
export type SchemaOnSiteGenerationVentilationStrategy = OnSiteGeneration["ventilation_strategy"];

// Zone and building fabric 
export type SchemaZone = Zone;
export type SchemaLighting = Zone["Lighting"];
export type SchemaBuildingElement = Zone["BuildingElement"][string];
type BuildingElementType = SchemaBuildingElement["type"];
export type SchemaBuildingElementOfType<T extends BuildingElementType> = Extract<SchemaBuildingElement, { type: T }>;
export type SchemaBuildingElementGround = SchemaBuildingElementOfType<"BuildingElementGround">;
export type SchemaBuildingElementOpaque = SchemaBuildingElementOfType<"BuildingElementOpaque">;
export type SchemaBuildingElementTransparent = SchemaBuildingElementOfType<"BuildingElementTransparent">;
export type SchemaBuildingElementPartyWall = SchemaBuildingElementOfType<"BuildingElementPartyWall">;
export type SchemaArealHeatCapacity = SchemaBuildingElementGround["areal_heat_capacity"];
export type SchemaColour = NonNullable<SchemaBuildingElementOpaque["colour"]>;

export type SchemaFloorType = SchemaBuildingElementGround["floor_type"];
export type SchemaSlabEdgeInsulation = Extract<SchemaBuildingElementGround, { floor_type: "Slab_edge_insulation" }>;
export type SchemaEdgeInsulation = SchemaSlabEdgeInsulation["edge_insulation"];
export type SchemaEdgeInsulationHorizontal = Simplify<SchemaEdgeInsulation[number]> & { type: "horizontal" };
export type SchemaEdgeInsulationVertical = Simplify<SchemaEdgeInsulation[number]> & { type: "vertical" };

export type SchemaWindowPart = NonNullable<SchemaBuildingElementTransparent["window_part_list"]>[number];
export type SchemaWindowShadingObject = SchemaBuildingElementTransparent["shading"][number];
export type SchemaWindowShadingType = SchemaWindowShadingObject["type"];
type WindowTreatment = NonNullable<SchemaBuildingElementTransparent["treatment"]>[number];
export type SchemaWindowTreatmentControl = WindowTreatment["controls"];
export type SchemaWindowTreatmentType = WindowTreatment["type"];

export type SchemaThermalBridgingLinear = Extract<AnyThermalBridge, { type: "ThermalBridgeLinear" }>;
export type SchemaThermalBridgingPoint = Extract<AnyThermalBridge, { type: "ThermalBridgePoint" }>;
export type SchemaThermalBridgeJunctionType = SchemaThermalBridgingLinear["junction_type"];

// Infiltration and ventilation ───
export type SchemaInfiltrationVentilation = SchemaFhsInputSchema["InfiltrationVentilation"];
export type SchemaTerrainClass = SchemaInfiltrationVentilation["terrain_class"];
export type SchemaVentilationShieldClass = SchemaInfiltrationVentilation["shield_class"];
export type SchemaVent = SchemaInfiltrationVentilation["Vents"][string];
export type SchemaVentilationLeaks = SchemaInfiltrationVentilation["Leaks"];
export type SchemaLeaksTestPressure = SchemaVentilationLeaks["test_pressure"];

export type SchemaMechanicalVentilation = NonNullable<SchemaInfiltrationVentilation["MechanicalVentilation"]>[string];
export type SchemaMechVentType = SchemaMechanicalVentilation["vent_type"];
export type SchemaMechVentMvhr = Extract<SchemaMechanicalVentilation, { vent_type: "MVHR"; mvhr_eff: number }>;
export type SchemaMechVentCommon = Pick<SchemaMechVentMvhr, "design_zone_cooling_covered_by_mech_vent" | "design_zone_heating_covered_by_mech_vent" | "EnergySupply" | "design_outdoor_air_flow_rate" | "SFP_in_use_factor">;
export type SchemaMVHRLocation = SchemaMechVentMvhr["mvhr_location"];
export type SchemaMechanicalVentilationDuctwork = SchemaMechVentMvhr["ductwork"][number];
export type SchemaDuctShape = SchemaMechanicalVentilationDuctwork["cross_section_shape"];
export type SchemaDuctType = SchemaMechanicalVentilationDuctwork["duct_type"];
type DecentralisedMev = Extract<SchemaMechanicalVentilation, { vent_type: "Decentralised continuous MEV"; product_reference: string }>;
export type SchemaMechanicalVentilationInstallationType = DecentralisedMev["installation_type"];
export type SchemaMechanicalVentilationInstallationLocation = DecentralisedMev["installation_location"];

// Wet heat sources ─
export type SchemaHeatSourceWetHeatPump = Extract<AnyHeatSourceWet, { type: "HeatPump" }>;
export type SchemaHeatSourceWetBoiler = Extract<AnyHeatSourceWet, { type: "Boiler" }>;
export type SchemaHeatSourceWetHeatBatteryInput = Extract<AnyHeatSourceWet, { type: "HeatBattery" }>;
export type SchemaHeatSourceWetHiuInput = Extract<AnyHeatSourceWet, { type: "HIU" }>;
export type SchemaHeatSourceWetDetails = SchemaBoilerWithProductReference | SchemaHeatSourceWetHeatBatteryInput | SchemaHeatSourceWetHeatPump | SchemaHeatSourceWetHiuInput;
export type SchemaHeatNetworkType = Extract<AnyHeatSourceWet, { is_heat_network: true }>["heat_network_type"];

export type SchemaHeatSourceWetHeatPumpWithProductReference = Extract<SchemaHeatSourceWetHeatPump, { product_reference: string }>;
type HeatPumpFull = Exclude<SchemaHeatSourceWetHeatPump, { product_reference: string }>;
export type SchemaHeatPumpBackupControlType = HeatPumpFull["backup_ctrl_type"];
export type SchemaHeatPumpSinkType = HeatPumpFull["sink_type"];
export type SchemaHeatPumpSourceType = HeatPumpFull["source_type"];
export type SchemaBufferTank = NonNullable<SchemaHeatSourceWetHeatPump["BufferTank"]>;

export type SchemaBoilerWithProductReference = Extract<SchemaHeatSourceWetBoiler, { product_reference: string }>;
export type SchemaBoilerLocationType = Extract<SchemaHeatSourceWetBoiler, { rated_power: number }>["boiler_location"];
export type SchemaHeatBatteryWithProductReference = Extract<SchemaHeatSourceWetHeatBatteryInput, { product_reference: string }>;

// Space heating and cooling ──────
export type SchemaSpaceHeatSystem = NonNullable<SchemaFhsInputSchema["SpaceHeatSystem"]>;
export type SchemaSpaceCoolSystemDetails = NonNullable<SchemaFhsInputSchema["SpaceCoolSystem"]>[string];
export type SchemaElecStorageHeaterWithProductReference = Extract<AnySpaceHeatSystem, { type: "ElecStorageHeater"; product_reference: string }>;
export type SchemaInstantElecHeater = Extract<AnySpaceHeatSystem, { type: "InstantElecHeater" }>;
export type SchemaConvectiveType = SchemaInstantElecHeater["convective_type"];
export type SchemaWarmAir = Extract<AnySpaceHeatSystem, { type: "WarmAir" }>;
export type SchemaWetDistribution = Extract<AnySpaceHeatSystem, { type: "WetDistribution" }>;

type AnyWetEmitter = SchemaWetDistribution["emitters"][number];
export type SchemaRadiatorWithProductReference = Extract<AnyWetEmitter, { wet_emitter_type: "radiator"; product_reference: string }>;
export type SchemaUfhWithProductReference = Extract<AnyWetEmitter, { wet_emitter_type: "ufh"; product_reference: string }>;
export type SchemaFancoilWithProductReference = Extract<AnyWetEmitter, { wet_emitter_type: "fancoil"; product_reference: string }>;

// The raw schema's rule tying these fields to the control class never applies (it checks the wrong level), so the
// generated controller is a loose object. These keep the intended split.
type EcoDesignController = SchemaWetDistribution["ecodesign_controller"];
export type SchemaEcoDesignControllerNoWeatherCompensator = EcoDesignController & { ecodesign_control_class: 1 | 4 | 5 | 8 };
export type SchemaEcoDesignControllerWeatherCompensator = EcoDesignController & {
	ecodesign_control_class: 2 | 3 | 6 | 7;
	min_outdoor_temp: number;
	max_outdoor_temp: number;
	min_flow_temp: number;
};

// Hot water
// The raw schema leaves the "header tank" / "mains water" objects empty (the FHS wrapper fills them in),
// so there is no temperature shape any more: any object is accepted, and `{}` is enough.
export type SchemaHeaderTankOrMainsWater = Record<string, unknown>;
export type SchemaColdWaterSourceType = keyof SchemaFhsInputSchema["ColdWaterSource"];
export type SchemaColdWaterSource = { ColdWaterSource: SchemaColdWaterSourceType };

export type SchemaHotWaterSourceDetails = NonNullable<SchemaFhsInputSchema["HotWaterSource"]["hw cylinder"]>;
export type SchemaStorageTank = Extract<SchemaHotWaterSourceDetails, { type: "StorageTank" }>;
export type SchemaSmartHotWaterTank = Extract<SchemaHotWaterSourceDetails, { type: "SmartHotWaterTank" }>;
export type SchemaWaterPipework = NonNullable<SchemaTank["primary_pipework"]>[number];
export type SchemaWaterPipeworkLocation = SchemaWaterPipework["location"];
export type SchemaWaterPipeContentsType = SchemaWaterPipework["pipe_contents"];

export type SchemaBathDetails = NonNullable<HotWaterDemand["Bath"]>[string];
export type SchemaOtherWaterUseDetails = NonNullable<HotWaterDemand["Other"]>[string];
type SchemaShower = NonNullable<HotWaterDemand["Shower"]>[string];
export type SchemaMixerShower = Extract<SchemaShower, { type: "MixerShower" }>;
export type SchemaInstantElecShower = Extract<SchemaShower, { type: "InstantElecShower" }>;
export type SchemaWWHRS = SchemaFhsInputSchema["WWHRS"];