<script setup lang="ts">
import { getUrl, type HeatSourceData } from "#imports";
import { v4 as uuidv4 } from "uuid";
import PackagedProductInset from "~/components/PackagedProductInset.vue";
import { useHeatSources } from "~/composables/heatSources";
import type { ErrorName } from "~/errors.types";
import type { AnyPcdbProduct, Product } from "~/pcdb/pcdb.types";
import { bufferTankDailyEnergyLossZod, bufferTankPumpFlowRateZod, bufferTankPumpPowerZod, bufferTankVolumeZod } from "~/stores/ecaasStore.schema";
import { heatSourceTypesWithDisplay } from "~/utils/display";
import { hasPackagedProduct } from "~/utils/products";
import { litrePerMinute } from "~/utils/units/flowRate";
import { kilowatt, kilowattHour } from "~/utils/units/power";
import { litre } from "~/utils/units/volume";
import { zodTypeAsFormKitValidation } from "~/utils/zodToFormKitValidation";

const title = "Heat source";
const store = useEcaasStore();
const route = useRoute();
const { handleInvalidSubmit, errorMessages, addError, clearErrors } = useErrorSummary();

const { autoSaveElementForm, getStoreIndex } = useForm();
const { createWaterCylinder } = useHeatSources();

const heatSourceStoreData = store.spaceHeating.heatSource.data;
const index = getStoreIndex(heatSourceStoreData);
const heatSourceData = useItemToEdit("heatSource", heatSourceStoreData);
const model = ref(heatSourceData?.data as HeatSourceData);
const id = heatSourceData?.data.id ?? uuidv4();

const applyHeatSourceQueryDefaults = () => {
	if (route.params.heatSource !== "create") return;

	model.value = {
		id: model.value?.id ?? id,
	} as HeatSourceData;
};

watch(
	() => [route.params.heatSource, route.query.typeOfHeatSource],
	() => {
		applyHeatSourceQueryDefaults();
	},
	{ immediate: true },
);

export type HeatPumpModelType = Extract<HeatSourceData, { typeOfHeatSource: "heatPump" }>;
export type BoilerModelType = Extract<HeatSourceData, { typeOfHeatSource: "boiler" }>;
export type HeatBatteryModelType = Extract<HeatSourceData, { typeOfHeatSource: "heatBattery" }>;
export type HeatInterfaceUnitModelType = Extract<HeatSourceData, { typeOfHeatSource: "heatInterfaceUnit" }>;

const productBrandName = ref<string | undefined>();
const packagedProduct = ref<Product | undefined>();
const incompatibleEnergySource = ref(false);
const incompatibleEnergySourceFuel = ref<string | undefined>();

if (hasPackagedProduct(model.value)) {
	const packagedProductData = await useProductData(model.value.packagedProductReference!);
	packagedProduct.value = packagedProductData ?? undefined;
}

const addIncompatibleEnergySourceError = () => {
	if (!incompatibleEnergySource.value) return;

	addError({
		id: "incompatibleEnergySource",
		text: `This product uses ${incompatibleEnergySourceFuel.value} which hasn't been added as an energy source for this dwelling. To change this go to General details.`,		
	});
};

const handleSubmitInvalid = (node: FormKitNode) => {
	handleInvalidSubmit(node);
	addIncompatibleEnergySourceError();

	window.scrollTo(0, 0);
};

const saveForm = () => {
	clearErrors();

	if (incompatibleEnergySource.value) {
		addIncompatibleEnergySourceError();
		window.scrollTo(0, 0);
		return;
	}

	store.$patch((state) => {
		const { heatSource } = state.spaceHeating;
		const heatSourceItem = heatSource.data[index];

		if (!heatSourceItem) {
			throw new Error("No heat source found to save");
		}

		heatSourceItem.complete = true;
		heatSource.complete = false;
	});

	navigateTo("/space-heating");
};

function removePackagedProducts(packageProductIds: string[]) {
	store.$patch((state) => {
		const heatSources = state.spaceHeating.heatSource.data.filter((x) => {
			return !("packagedProductReference" in x.data) || !packageProductIds.includes((x.data.id));
		});
		store.$patch({
			spaceHeating: {
				heatSource: {
					data: heatSources,
				},
			},
		});
	});
}

watch(
	() => model.value,
	(newData, initialData) => {
		if (!newData?.typeOfHeatSource) return;

		if (
			initialData?.typeOfHeatSource &&
			initialData.typeOfHeatSource !== newData.typeOfHeatSource
		) {
			errorMessages.value = [];
			model.value = { typeOfHeatSource: newData.typeOfHeatSource, id: initialData.id } as HeatSourceData;
			if (initialData.typeOfHeatSource === "heatPump") {
				removePackagedProducts(initialData.packageProductIds ?? []);
			}
		}

		if (
			model.value.typeOfHeatSource === "heatPump" &&
			isCommunalHeatNetworkWithBoosterHeatPump()
		) {
			model.value.typeOfHeatPump = "booster";
		}
		
		if (model.value && !model.value.name) {
			model.value.name = getHeatSourceDefaultName(model.value);
		}
	},
);

autoSaveElementForm<HeatSourceData>({
	model,
	storeData: store.spaceHeating.heatSource,
	defaultName: "Heat source",
	onPatch: (state, newData, index, prevData) => {
		const existingData = prevData?.data as HeatSourceData;
		newData.data.id ??= id;

		createWaterCylinder("spaceHeating", state, newData.data, existingData, newData.data);

		state.spaceHeating.heatSource.data[index] = newData;
		state.spaceHeating.heatSource.complete = false;
	},
});

function updateHeatSource(type: string) {
	watch(() => model.value[`${type}` as keyof HeatSourceData], (newHeatSourceSubtype, initialHeatSourceSubtype) => {
		if (newHeatSourceSubtype !== initialHeatSourceSubtype) {
			if ("productReference" in model.value && type !== "typeOfHeatNetwork") {
				model.value.productReference = "";
			}
			const defaultName = getHeatSourceDefaultName(model.value);
			model.value.name = defaultName;
			store.spaceHeating.heatSource.data[index]!.data.name = defaultName;
		}
	});
}

function handleProductLoaded(product: AnyPcdbProduct) {
	if (hasModelDetails(product)) {
		productBrandName.value = product.brandName;
	}
}

function handleIncompatibleEnergySource(value: boolean, fuel?: string) {
	incompatibleEnergySource.value = value;
	incompatibleEnergySourceFuel.value = fuel;
}

const heatNetwork = computed(() => store.spaceHeating.heatNetworks.data[0]?.data);

function isCommunalHeatNetworkWithoutBoosterHeatPump() {
	return heatNetwork.value?.typeOfHeatNetwork === "communalHeatNetwork"
		&& !heatNetwork.value.boosterHeatPump;
}

function isCommunalHeatNetworkWithBoosterHeatPump() {
	return heatNetwork.value?.typeOfHeatNetwork === "communalHeatNetwork"
		&& heatNetwork.value.boosterHeatPump;
}

function isDistrictHeatNetwork() {
	return heatNetwork.value?.typeOfHeatNetwork === "sleevedDistrictHeatNetwork"
		|| heatNetwork.value?.typeOfHeatNetwork === "unsleevedDistrictHeatNetwork";
}

function getHeatSourceTypeHelpText() {
	if (!heatNetwork.value) {
		return "A heat interface unit cannot be added as there is no heat network";
	}

	if (isCommunalHeatNetworkWithoutBoosterHeatPump()) {
		return "As a traditional communal heat network has been added, the heat source must be a heat interface unit";
	}

	if (isCommunalHeatNetworkWithBoosterHeatPump()) {
		return "As a 5th generation (ambient loop) communal heat network has been added, the heat source must be a booster heat pump";
	}

	if (isDistrictHeatNetwork())
		return "As a district heat network has been added, the heat source must be a HIU";
}

const heatSourceOptions = computed(() => {
	if (isCommunalHeatNetworkWithoutBoosterHeatPump() || isDistrictHeatNetwork()) {
		return {
			heatInterfaceUnit: heatSourceTypesWithDisplay.heatInterfaceUnit,
		};
	}
	if (isCommunalHeatNetworkWithBoosterHeatPump()) {
		return {
			heatPump: "Booster heat pump",
		};
	}

	const { heatInterfaceUnit, ...optionsWithoutHIU } = heatSourceTypesWithDisplay;

	return optionsWithoutHIU;
});

const boilers = heatSourceStoreData
	.filter(x => x.data.typeOfHeatSource === "boiler")
	.map(x => [x.data.id, x.data.name] as [string, string]);

const { mounted } = useMounted();

</script>

<template>
	<Head>
		<Title>{{ title }}</Title>
	</Head>
	<h1 class="govuk-heading-l">{{ title }}</h1>
	<div class="govuk-inset-text">
		<p>Add in the heat sources required for space heating systems.</p>
	</div>
	<GovErrorSummary
		v-if="(route.query.error as ErrorName) === 'DHW_HEAT_SOURCE_CONFLICT'"
		:error-list="[
			{
				id: 'heatSourceConflictError',
				text: `
					This product comes with a hot water cylinder, 
					but there is already a hot water cylinder added and you cannot have two hot water cylinders.`,
			}
		]"
		:use-links="false"
		test-id="heatSourceConflictError"
	/>
	<PackagedProductInset
		v-if="hasPackagedProduct(model) && packagedProduct"
		:model="model"
		:packaged-product="packagedProduct"
		type="boiler"
	/>
	<FormKit
		v-model="model"
		type="form"
		:actions="false"
		:incomplete-message="false"
		@submit="saveForm"
		@submit-invalid="handleSubmitInvalid">
		<GovErrorSummary :error-list="errorMessages" test-id="heatSourceErrorSummary" />
		<FormKit
			id="typeOfHeatSource"
			type="govRadios"
			label="Type of heat source"
			:options="(heatSourceOptions as Record<string, string>)"
			name="typeOfHeatSource"
			validation="required"
			:disabled="hasPackagedProduct(model)"
			:help="getHeatSourceTypeHelpText()"
		/>
		<ClientOnly>
			<HeatPumpSection
				v-if="mounted && model?.typeOfHeatSource === 'heatPump'"
				:model="(model as HeatPumpModelType)"
				:index="index"
				:boilers="boilers"
				add-boiler-page-id="heatSourceCreate"
				page="space heating"
				:on-incompatible-energy-source="handleIncompatibleEnergySource"
				@update-heat-pump-model="updateHeatSource"
				@product-loaded="handleProductLoaded"
			/>
		</ClientOnly>
		<template v-if="mounted && model?.typeOfHeatSource === 'heatPump'">
			<FormKit
				id="hasBufferTank"
				type="govBoolean"
				label="Is there a buffer tank?"
				name="hasBufferTank"
				validation="required"
			/>
			<template v-if="model.hasBufferTank">
				<FormKit
					id="bufferTankDailyEnergyLoss"
					type="govInputWithUnit"
					label="Daily energy loss from buffer tank"
					help="Enter the estimated energy lost from the tank per day"
					name="bufferTankDailyEnergyLoss"
					:validation="zodTypeAsFormKitValidation(bufferTankDailyEnergyLossZod)"
					:unit="kilowattHour"
				/>
				<FormKit
					id="bufferTankVolume"
					type="govInputWithUnit"
					label="Volume of buffer tank"
					name="bufferTankVolume"
					:validation="zodTypeAsFormKitValidation(bufferTankVolumeZod)"
					:unit="litre"
				/>
				<FormKit
					id="bufferTankPumpFlowRate"
					type="govInputWithUnit"
					label="Flow rate of buffer tank pump"
					name="bufferTankPumpFlowRate"
					:validation="zodTypeAsFormKitValidation(bufferTankPumpFlowRateZod)"
					:unit="litrePerMinute"
				/>
				<FormKit
					id="bufferTankPumpPower"
					type="govInputWithUnit"
					label="Power of buffer tank pump"
					name="bufferTankPumpPower"
					:validation="zodTypeAsFormKitValidation(bufferTankPumpPowerZod)"
					:unit="kilowatt"
				/>
			</template>
		</template>
		<BoilerSection
			v-if="mounted && model?.typeOfHeatSource === 'boiler'"
			:model="(model as BoilerModelType)"
			:index="index"
			page="space heating"
			:on-incompatible-energy-source="handleIncompatibleEnergySource"
			@update-boiler-model="updateHeatSource"
			@product-loaded="handleProductLoaded"		/>
		<HeatBatterySection
			v-if="mounted && model?.typeOfHeatSource === 'heatBattery'"
			:model="(model as HeatBatteryModelType)"
			:index="index"
			page="space heating"
			:on-incompatible-energy-source="handleIncompatibleEnergySource"
			@update-heat-battery-model="updateHeatSource"
			@product-loaded="handleProductLoaded"
		/>
		<HeatInterfaceUnitSection
			v-if="mounted && model?.typeOfHeatSource === 'heatInterfaceUnit'"
			:model="(model as HeatInterfaceUnitModelType)" 
			:index="index"
			page="space heating"
			@update-heat-interface-unit-model="updateHeatSource"
			@product-loaded="handleProductLoaded"
		/>
		<HemDefaultProductWarning :brand-names="[productBrandName]" />
		<div class="govuk-button-group">
			<FormKit type="govButton" label="Save and mark as complete" test-id="saveAndComplete" :ignore="true" />
			<GovButton :href="getUrl('spaceHeating')" secondary test-id="saveProgress">Save progress</GovButton>
		</div>
	</FormKit>
</template>