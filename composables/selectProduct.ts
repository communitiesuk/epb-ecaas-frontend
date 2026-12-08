import { v4 as uuidv4 } from "uuid";
import { EcaasError } from "~/errors.types";
import { heatPumpProductTypesMap, isDisplayProduct, type BoilerProduct, type DisplayProduct, type HeatPumpProduct, type HeatPumpProductTypes, type HotWaterOnlyHeatPumpProduct, type HybridHeatPumpProduct, type Product, type TechnologyGroup, type TechnologyType } from "~/pcdb/pcdb.types";
import type { SchemaMechVentType } from "~/schema/aliases";
import { isHotWaterHeatSource } from "~/utils/heatSources";
import { useProductData } from "./productData";

type HeatSourceSection = "spaceHeating" | "domesticHotWater";

export function useSelectHeatSourceProduct(_products: DisplayProduct[], _heatSourceProductType: (HeatSourceProductType | TechnologyGroup)) {
	const store = useEcaasStore();

	const selectProduct = async (
		state: EcaasState,
		source: HeatSourceSection,
		heatSourceData: HeatSourceData | DomesticHotWaterHeatSourceData | undefined,
		product: DisplayProduct | Product,
		addBoilerProduct: (newProduct: BoilerProduct) => string,
		removeBoilerProduct: (id: string) => void,
	) => {
		if (!heatSourceData || (isHotWaterHeatSource(heatSourceData) && heatSourceData.isExistingHeatSource)) {
			return;
		}

		if (heatSourceData.typeOfHeatSource === "boiler") {
			const boilerProduct = product as (DisplayProduct | BoilerProduct);
			heatSourceData.needsSpecifiedLocation = boilerProduct.boilerLocation === "unknown";
			delete heatSourceData.specifiedLocation;
		}

		if (heatSourceData.typeOfHeatSource === "heatPump") {
			store.$patch((state) => {
				const heatEmitters = state.spaceHeating.heatEmitters.data;
				for (const emitter of heatEmitters) {
					if (emitter.data.typeOfHeatEmitter === "wetDistributionSystem" && "heatSource" in emitter.data && emitter.data.heatSource === heatSourceData.id) {
						emitter.complete = false;
					}
				}
				state.spaceHeating.heatEmitters.complete = false;
			});
			const heatPumpProduct = product as (DisplayProduct | HeatPumpProduct | HybridHeatPumpProduct);

			heatSourceData.typeOfHeatPump = heatPumpProductTypesMap[heatPumpProduct.technologyType as HeatPumpProductTypes];
			heatSourceData.packageProductIds ??= [];

			if (heatSourceData.packageProductIds.length) {
				const mechVentData = state.infiltrationAndVentilation.mechanicalVentilation.data;
				const waterStorageData = state.domesticHotWater.waterStorage.data;

				for (const packagedId of [...heatSourceData.packageProductIds]) {
					removeBoilerProduct(packagedId);

					const ventIdx = mechVentData.findIndex(x => x.data.id === packagedId);

					if (ventIdx >= 0) {
						mechVentData.splice(ventIdx, 1);
					}

					const storageIdx = waterStorageData.findIndex(x => x.data.id === packagedId);

					if (storageIdx >= 0) {
						const heatSourceForWaterStorageInDHW = state.domesticHotWater.heatSources.data.findIndex(x => x.data.heatSourceId === heatSourceData.id);
						waterStorageData.splice(storageIdx, 1);
						if (heatSourceForWaterStorageInDHW >= 0) {
							state.domesticHotWater.heatSources.data.splice(heatSourceForWaterStorageInDHW, 1);
						}

					}
				}
				heatSourceData.packageProductIds = [];
			}

			if (heatPumpProduct.technologyType === "HybridHeatPump") {
				useProductData(heatPumpProduct.boilerProductID!).then(boiler => {
					const boilerData = boiler as BoilerProduct;
					const boilerId = addBoilerProduct?.(boilerData);

					heatSourceData.packageProductIds?.push(boilerId);
				});
			}

			if (heatPumpProduct.technologyType === "ExhaustAirMevHeatPump" ||
				heatPumpProduct.technologyType === "ExhaustAirMixedHeatPump" ||
				heatPumpProduct.technologyType === "ExhaustAirMvhrHeatPump"
			) {
				const mechanicalVentilationData = state.infiltrationAndVentilation.mechanicalVentilation.data;

				const heatPumpMechVentTypeMap: Partial<Record<TechnologyType, SchemaMechVentType | undefined>> = {
					"ExhaustAirMevHeatPump": "Centralised continuous MEV",
					"ExhaustAirMvhrHeatPump": "MVHR",
				};

				const heatPumpType = heatPumpProductTypesMap[heatPumpProduct.technologyType];
				const mechanicalVentilation: Partial<MechanicalVentilationData> = {
					id: uuidv4(),
					name: `${heatPumpTypes[heatPumpType]} HP`,
					productReference: heatPumpProduct.id,
					typeOfMechanicalVentilationOptions: heatPumpMechVentTypeMap[heatPumpProduct.technologyType],
					packagedProductReference: heatPumpProduct.id,
				};

				mechanicalVentilationData.push({
					data: mechanicalVentilation as MechanicalVentilationData,
				});

				heatSourceData.packageProductIds?.push(mechanicalVentilation.id!);
			}
			const waterStorage = state.domesticHotWater.waterStorage.data;
			const dhwHeatSources = state.domesticHotWater.heatSources.data;


			const setDataFromProduct = (details: HeatPumpProduct | HotWaterOnlyHeatPumpProduct) => {
				if (!details.vesselType) {
					throw new Error("Vessel type should be specified at this point");
				};

				heatSourceData.tankVolumeDeclared = details.tankVolumeDeclared;
				heatSourceData.dailyLossesDeclared = details.dailyLossesDeclared;
				heatSourceData.heatExchangerSurfaceAreaDeclared = details.heatExchangerSurfaceAreaDeclared;
				heatSourceData.packagedWithWaterCylinder = true;

				if (heatSourceData.packagedWithWaterCylinder) {
					heatSourceData.waterCylinderConfiguration = undefined!;
				}
			};
			const data = isDisplayProduct(heatPumpProduct)
				? await useProductData(heatPumpProduct.id, true)
				: heatPumpProduct;
			if (heatSourceData.typeOfHeatPump === "airSource" && data && "sinkType" in data && data.sinkType === "Air") {
				store.$patch((state) => {
					for (const emitter of state.spaceHeating.heatEmitters.data) {
						if (emitter.data.typeOfHeatEmitter === "wetDistributionSystem" && "heatSource" in emitter.data && emitter.data.heatSource === heatSourceData.id) {
							emitter.data.heatSource = "";
						}
					}
				});
			}
			heatSourceData.sinkType = data && "sinkType" in data ? data.sinkType : undefined;
			if (data != undefined && "vesselType" in data && data.vesselType) {
				if (waterStorage.length || (source === "spaceHeating" && dhwHeatSources.length)) {
					throw new EcaasError("DHW_HEAT_SOURCE_CONFLICT");
				}
				setDataFromProduct(data);
			}
		}

		(heatSourceData as PcdbProduct).productReference = product.id;
	};

	const createBoiler = (boilerData: BoilerProduct, packagedProductReference: string): Partial<HeatSourceData> => ({
		id: uuidv4(),
		name: boilerData.technologyType === "CombiBoiler" ? boilerTypes.combiBoiler : boilerTypes.regularBoiler,
		productReference: boilerData.id,
		typeOfHeatSource: "boiler",
		typeOfBoiler: boilerData.technologyType === "CombiBoiler" ? "combiBoiler" : "regularBoiler",
		needsSpecifiedLocation: boilerData.boilerLocation === "unknown",
		...(boilerData.boilerLocation && boilerData.boilerLocation !== "unknown" ? {
			specifiedLocation: boilerData.boilerLocation,
		} : {}),
		packagedProductReference,
	});

	const selectHeatSourceProduct = async (
		product: DisplayProduct,
		getHeatSources: (storeState: EcaasState) => EcaasForm<HeatSourceData>[] | undefined,
		heatSourceIndex: number,
	) => {
		return new Promise<void>((resolve, reject) => {
			store.$patch((state) => {
				const heatSources = getHeatSources(state);
				const heatSourceData = heatSources?.[heatSourceIndex]?.data;

				const addBoilerProduct = (boilerData: BoilerProduct) => {
					const heatSourceBoiler = createBoiler(boilerData, product.id);

					state.spaceHeating.heatSource.data.splice(heatSourceIndex + 1, 0, {
						data: heatSourceBoiler as HeatSourceData,
					});

					return heatSourceBoiler.id!;
				};

				const removeBoilerProduct = (id: string) => {
					const boilerToRemoveIdx = state.spaceHeating.heatSource.data.findIndex(x => x.data.id === id);

					if (boilerToRemoveIdx >= 0) {
						state.spaceHeating.heatSource.data.splice(boilerToRemoveIdx, 1);
					}
				};

				selectProduct(
					state,
					"spaceHeating",
					heatSourceData,
					product,
					addBoilerProduct,
					removeBoilerProduct,
				)
					.then(resolve)
					.catch(reject);
			});
		});
	};

	const selectHotWaterHeatSourceProduct = async (
		product: DisplayProduct,
		getHeatSources: (storeState: EcaasState) => EcaasForm<DomesticHotWaterHeatSourceData>[] | undefined,
		heatSourceIndex: number,
	) => {
		return new Promise<void>((resolve, reject) => {
			store.$patch((state) => {
				const heatSources = getHeatSources(state);
				const heatSourceData = heatSources?.[heatSourceIndex]?.data;

				const addBoilerProduct = (boilerData: BoilerProduct) => {
					const heatSourceBoiler: Partial<DomesticHotWaterHeatSourceData> = {
						...createBoiler(boilerData, product.id),
						isExistingHeatSource: false,
						heatSourceId: "NEW_HEAT_SOURCE",
					};

					state.domesticHotWater.heatSources.data.splice(heatSourceIndex + 1, 0, {
						data: heatSourceBoiler as DomesticHotWaterHeatSourceData,
					});

					return heatSourceBoiler.id!;
				};

				const removeBoilerProduct = (id: string) => {
					const boilerToRemoveIdx = state.domesticHotWater.heatSources.data.findIndex(x => x.data.id === id);

					if (boilerToRemoveIdx !== -1) {
						state.domesticHotWater.heatSources.data.splice(boilerToRemoveIdx, 1);
					}
				};

				selectProduct(
					state,
					"domesticHotWater",
					heatSourceData,
					product,
					addBoilerProduct,
					removeBoilerProduct,
				)
					.then(resolve)
					.catch(reject);
			});
		});
	};

	return {
		selectHeatSourceProduct,
		selectHotWaterHeatSourceProduct,
	};
}