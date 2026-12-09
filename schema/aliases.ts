import type { Simplify } from "type-fest";
import type { SchemaBuildingElementGround, SchemaBuildingElementOpaque, SchemaBuildingElementTransparent, SchemaColdWaterSource, SchemaElectricBattery, SchemaFancoilWithProductReference, SchemaFhsInputAllowingTypeGenSchema, SchemaHeatSourceWetBoiler, SchemaHeatSourceWetHeatPump, SchemaInstantElecHeater, SchemaMassDistributionClass, SchemaMechVentMvhr, SchemaRadiatorWithProductReference, SchemaSlabEdgeInsulation, SchemaTank, SchemaThermalBridgeLinear, SchemaThermalBridgePoint, SchemaUfhWithProductReference } from "./generated/types.gen";

// Some aliases to names in the API schema generated types, sometimes for more graceful backwards compatibility
// as different names get used in the upstream schemas

export type SchemaFhsInputSchema = SchemaFhsInputAllowingTypeGenSchema;
export type SchemaInfiltrationVentilation = SchemaFhsInputSchema["InfiltrationVentilation"];
export type SchemaMechanicalVentilation = NonNullable<SchemaInfiltrationVentilation["MechanicalVentilation"]>[string];
export type VentType = SchemaMechanicalVentilation["vent_type"];
type OnSiteGeneration = NonNullable<SchemaFhsInputSchema["OnSiteGeneration"]>;
export type OnSiteGenerationVentilationStrategy = OnSiteGeneration[string]["ventilation_strategy"];
export type SchemaSpaceHeatSystem = NonNullable<SchemaFhsInputSchema["SpaceHeatSystem"]>;
export type SchemaSpaceHeatSystemDetails = NonNullable<SchemaFhsInputSchema["SpaceHeatSystem"]>[string];
export type SchemaSpaceCoolSystemDetails = NonNullable<SchemaFhsInputSchema["SpaceCoolSystem"]>[string];
export type SchemaZoneInput = SchemaFhsInputSchema["Zone"][string];
export type SchemaHotWaterSourceDetails = NonNullable<SchemaFhsInputSchema["HotWaterSource"]["hw cylinder"]>;
export type MassDistributionClass = SchemaMassDistributionClass;
export type MVHRLocation = SchemaMechVentMvhr["mvhr_location"];
export type FloorType = SchemaBuildingElementGround["floor_type"];
export type SchemaBuildingElement = SchemaFhsInputSchema["Zone"][string]["BuildingElement"][string];
type BuildingElementType = SchemaBuildingElement["type"];
export type BuildingElementOfType<T extends BuildingElementType> = Extract<SchemaBuildingElement, { type: T }>;
export type BuildingElementGroundForSchema = BuildingElementOfType<"BuildingElementGround">;
export type BuildingElementPartyWallForSchema = BuildingElementOfType<"BuildingElementPartyWall">;
export type SchemaHeatSourceWetDetails = SchemaBoilerWithProductReference | SchemaHeatSourceWetHeatBatteryInput | SchemaHeatSourceWetHeatPumpInput | SchemaHeatSourceWetHiuInput;
export type SchemaHeatSourceWetHeatEmitterDetails = SchemaRadiatorWithProductReference | SchemaUfhWithProductReference | SchemaFancoilWithProductReference;
// utility function to make shading into valid external conditions
type SchemaExternalConditionsInputFhs = SchemaFhsInputSchema["ExternalConditions"];
export type SchemaShadingSegment = SchemaExternalConditionsInputFhs["shading_segments"][number];

export function externalConditions(shading: SchemaShadingSegment[]): SchemaExternalConditionsInputFhs {
	return {
		shading_segments: shading,
	};
}
type HotWaterDemand = Simplify<NonNullable<Required<SchemaFhsInputSchema["HotWaterDemand"]>>>;
export type SchemaBathDetailsOld = HotWaterDemand["Bath"][string];
export type SchemaBathDetails = HotWaterDemand["Bath"][string];
export type SchemaOtherWaterUseDetails = HotWaterDemand["Other"][string];
export type SchemaShower = HotWaterDemand["Shower"][string];
export type SchemaInverterType = OnSiteGeneration[string]["inverter_type"];
export type SchemaBatteryLocation = SchemaElectricBattery["battery_location"];
type Ductwork = SchemaMechVentMvhr["ductwork"][number];
export type SchemaDuctShape = Ductwork["cross_section_shape"];
export type SchemaDuctType = Ductwork["duct_type"];
export type SchemaShadingObject = NonNullable<SchemaExternalConditionsInputFhs["shading_segments"][number]["shading"]>[number];
export type SchemaShadingObjectType = SchemaShadingObject["type"];
export type SchemaBuildType = SchemaFhsInputSchema["General"]["build_type"];
export type SchemaTerrainClass = SchemaInfiltrationVentilation["terrain_class"];
export type SchemaVentilationShieldClass = SchemaInfiltrationVentilation["shield_class"];
type WindowTreatment = NonNullable<SchemaBuildingElementTransparent["treatment"]>[number];
export type SchemaWindowTreatmentControl = WindowTreatment["controls"];
export type SchemaWindowTreatmentType = WindowTreatment["type"];
export type SchemaWaterPipework = NonNullable<SchemaTank["primary_pipework"]>[number];
export type SchemaWaterPipeworkLocation = NonNullable<SchemaWaterPipework["location"]>;
export type SchemaWaterPipeContentsType = Exclude<NonNullable<SchemaWaterPipework["pipe_contents"]>, "air">;
export type SchemaWindowShadingObject = SchemaBuildingElementTransparent["shading"][number];
export type SchemaWindowShadingType = SchemaWindowShadingObject["type"];
export type SchemaMechVentType = VentType;
export type SchemaFuelType = Exclude<SchemaFhsInputSchema["EnergySupply"][string]["fuel"], "gas" | "custom" | "wood" | "gas" | "oil" | "coal">;
export type SchemaPhotovoltaicVentilationStrategy = OnSiteGenerationVentilationStrategy;
export type SchemaHeatSourceWetHeatPumpWithProductReference = Extract<SchemaHeatSourceWetHeatPump, { product_reference: string }>;
type HeatPumpFull = Exclude<SchemaHeatSourceWetHeatPump, { product_reference: string }>;
export type SchemaHeatPumpBackupControlType = HeatPumpFull["backup_ctrl_type"];
export type SchemaHeatPumpSinkType = HeatPumpFull["sink_type"];
export type SchemaHeatPumpSourceType = HeatPumpFull["source_type"];
export type SchemaHeatSourceWetHeatPumpInput = Extract<NonNullable<SchemaFhsInputSchema["HeatSourceWet"]>[string], { type: "HeatPump" }>;
export type SchemaBufferTank = NonNullable<SchemaHeatSourceWetHeatPumpInput["BufferTank"]>;
export type SchemaHeatSourceWetBoilerInput = Extract<NonNullable<SchemaFhsInputSchema["HeatSourceWet"]>[string], { type: "Boiler" }>;
export type SchemaHeatSourceWetHeatBatteryInput = Extract<NonNullable<SchemaFhsInputSchema["HeatSourceWet"]>[string], { type: "HeatBattery" }>;
export type SchemaHeatSourceWetHiuInput = Extract<NonNullable<SchemaFhsInputSchema["HeatSourceWet"]>[string], { type: "HIU" }>;
export type SchemaWindowPart = NonNullable<SchemaBuildingElementTransparent["window_part_list"]>[number];
export type SchemaLighting = SchemaFhsInputSchema["Zone"][string]["Lighting"];
export type SchemaThermalBridgingLinearFhs = SchemaThermalBridgeLinear;
export type SchemaThermalBridgingPoint = SchemaThermalBridgePoint;
export type SchemaEdgeInsulationHorizontal = Simplify<SchemaSlabEdgeInsulation["edge_insulation"][number]> & { type: "horizontal" };
export type SchemaEdgeInsulationVertical = Simplify<SchemaSlabEdgeInsulation["edge_insulation"][number]> & { type: "vertical" };
export type SchemaMechanicalVentilationDuctwork = Extract<NonNullable<SchemaFhsInputSchema["InfiltrationVentilation"]["MechanicalVentilation"]>[string], { vent_type: "MVHR", product_reference: string }>["ductwork"][number];
export type SchemaVent = SchemaFhsInputSchema["InfiltrationVentilation"]["Vents"][string];
export type SchemaVentilationLeaks = SchemaFhsInputSchema["InfiltrationVentilation"]["Leaks"];
export type SchemaLeaksTestPressure = SchemaVentilationLeaks["test_pressure"];
export type SchemaArealHeatCapacity = SchemaBuildingElementGround["areal_heat_capacity"];
export type SchemaThermalBridgeJunctionType = SchemaThermalBridgingLinearFhs["junction_type"];
export type SchemaColour = NonNullable<SchemaBuildingElementOpaque["colour"]>;
export type SchemaConvectiveType = SchemaInstantElecHeater["convective_type"];
export type SchemaEdgeInsulation = SchemaSlabEdgeInsulation["edge_insulation"];
export type SchemaLightingBulbs = SchemaFhsInputSchema["Zone"][string]["Lighting"]["bulbs"];
export type SchemaApplianceType = Exclude<keyof SchemaFhsInputSchema["Appliances"], "Otherdevices">;
export type SchemaColdWaterSourceType = SchemaColdWaterSource["ColdWaterSource"];
export type SchemaHeatNetworkType = (NonNullable<SchemaFhsInputSchema["HeatSourceWet"]>[string] & { is_heat_network: true })["heat_network_type"];
export type SchemaStorageTank = Extract<SchemaHotWaterSourceDetails, { type: "StorageTank" }>;
export type SchemaMechanicalVentilationInstallationType = Extract<SchemaMechanicalVentilation, { vent_type: "Decentralised continuous MEV", product_reference: string }>["installation_type"];
export type SchemaMechanicalVentilationInstallationLocation = Extract<SchemaMechanicalVentilation, { vent_type: "Decentralised continuous MEV", product_reference: string }>["installation_location"];
export type SchemaBoilerLocationType = Extract<SchemaHeatSourceWetBoiler, { rated_power: number }>["boiler_location"];
export type SchemaBoilerWithProductReference = Extract<SchemaHeatSourceWetBoilerInput, { product_reference: string, type: "Boiler" }>;
// We currently have an issue with WWHRS having a union of unknown which collapses the entire type to unknown so this is manual for now
type SchemaWWHRSKnownValue = {
	product_reference: string;
	ColdWaterSource: SchemaColdWaterSourceType;
};
export type SchemaWWHRS = Record<string, SchemaWWHRSKnownValue>;