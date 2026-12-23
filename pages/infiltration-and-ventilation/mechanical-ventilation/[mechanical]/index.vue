<script setup lang="ts">
import { getUrl, typeOfMechanicalVentilation, uniqueName, type MechanicalVentilationData } from "#imports";
import { v4 as uuidv4 } from "uuid";
import { useAssociatedItems } from "~/composables/associatedItems";
import { useProductData } from "~/composables/productData";
import type { Product } from "~/pcdb/pcdb.types";
import type { SchemaMVHRLocation } from "~/schema/aliases";
import { backDraughtProtectionOptions, installationLocationOptions, installationTypeOptions } from "~/utils/display";
import { hasPackagedProduct } from "~/utils/products";
import { unitValue } from "~/utils/units";
import { litrePerSecond } from "~/utils/units/flowRate";

const title = "Mechanical ventilation";
const store = useEcaasStore();
const route = useRoute();
const { getStoreIndex, autoSaveElementForm } = useForm();

const { mounted } = useMounted();

const mechanicalVentilationStoreData = store.infiltrationAndVentilation.mechanicalVentilation.data;
const index = getStoreIndex(mechanicalVentilationStoreData);
const mechanicalVentilationData = useItemToEdit("mechanical", mechanicalVentilationStoreData);
const id = mechanicalVentilationData?.data.id ?? uuidv4();

// prepopulate airFlowRate correctly when using old input format
if (typeof mechanicalVentilationData?.data.airFlowRate === "number") {
	mechanicalVentilationData.data.airFlowRate = unitValue(mechanicalVentilationData.data.airFlowRate, litrePerSecond);
}

const model = ref(mechanicalVentilationData?.data);

const ventTypeOptions: Record<MechanicalVentilationType, string> = {
	MVHR: "MVHR (Mechanical Ventilation with Heat recovery)",
	"Centralised MV": "Centralised MV (Centralised Mechanical Ventilation)",
	"Intermittent MEV": "Intermittent MEV (Mechanical Extract Ventilation)",
	"Centralised continuous MEV": "Centralised continuous MEV (Mechanical Extract Ventilation)",
	"Decentralised continuous MEV": "Decentralised continuous MEV (Mechanical Extract Ventilation)",
};

const airPathDiameterOptions = {
	100: "100 mm",
	150: "150 mm",
};

const mvhrLocationOptions: Record<SchemaMVHRLocation, SnakeToSentenceCase<SchemaMVHRLocation>> = {
	inside: "Inside",
	outside: "Outside",
};

const ventilationLabel = computed(() =>
	model.value?.typeOfMechanicalVentilationOptions === "Centralised MV"
		? "Centralised MV"
		: "MVHR",
);

const mvhrLocationLabel = computed(() => `${ventilationLabel.value} location`);

const mvhrLocationHint = computed(
	() => `Select whether the ${ventilationLabel.value} unit is located inside or outside the thermal envelope`,
);

const associatedItemOptions = useAssociatedItems(["wall", "roof", "window", "externalGlazedDoor", "none"]);
const mvhrAssociatedItemOptions = useAssociatedItems(["wall", "roof", "window", "none"]);

const packagedProduct = ref<Product | undefined>();

if (hasPackagedProduct(model.value)) {
	const packagedProductData = await useProductData(model.value.packagedProductReference!);
	packagedProduct.value = packagedProductData ?? undefined;
}

const saveForm = async (fields: MechanicalVentilationData) => {
	fields.hasAssociatedItem = !!fields.associatedItemId && fields.associatedItemId !== "none";

	store.$patch((state) => {
		const { mechanicalVentilation } = state.infiltrationAndVentilation;

		const commonFields = {
			id,
			name: fields.name,
			airFlowRate: fields.airFlowRate,
		};

		let mechanicalVentilationItem: MechanicalVentilationData;
		const packagedProductReference = (mechanicalVentilationData?.data && hasPackagedProduct(mechanicalVentilationData.data)) ?
			mechanicalVentilationData.data.packagedProductReference : undefined;

		switch (fields.typeOfMechanicalVentilationOptions) {
			case "Centralised continuous MEV":
				mechanicalVentilationItem = {
					...commonFields,
					typeOfMechanicalVentilationOptions: "Centralised continuous MEV",
					productReference: fields.productReference,
					midHeightOfAirFlowPath: fields.midHeightOfAirFlowPath,
					installedUnderApprovedScheme: fields.installedUnderApprovedScheme,
					associatedItemId: fields.associatedItemId,
					...(fields.hasAssociatedItem ? {
						hasAssociatedItem: fields.hasAssociatedItem,
					} : {
						hasAssociatedItem: false,
						pitch: fields.pitch,
						orientation: fields.orientation,
					}),
					...(fields.measuredFanPowerAndAirFlowRateKnown ? {
						measuredFanPowerAndAirFlowRateKnown: true,
						measuredAirFlowRate: fields.measuredAirFlowRate,
						measuredFanPower: fields.measuredFanPower,
					} : {
						measuredFanPowerAndAirFlowRateKnown: false,
					}),
					packagedProductReference,
				};
				break;

			case "Decentralised continuous MEV":
				mechanicalVentilationItem = {
					...commonFields,
					typeOfMechanicalVentilationOptions: "Decentralised continuous MEV",
					productReference: fields.productReference,
					installationType: fields.installationType,
					installationLocation: fields.installationLocation,
					installedUnderApprovedScheme: fields.installedUnderApprovedScheme,
					midHeightOfAirFlowPath: fields.midHeightOfAirFlowPath,
					associatedItemId: fields.associatedItemId,
					...(fields.hasAssociatedItem ? {
						hasAssociatedItem: fields.hasAssociatedItem,
					} : {
						hasAssociatedItem: false,
						pitch: fields.pitch,
						orientation: fields.orientation,
					}),
					packagedProductReference,
				};
				break;

			case "Intermittent MEV":
				mechanicalVentilationItem = {
					...commonFields,
					typeOfMechanicalVentilationOptions: fields.typeOfMechanicalVentilationOptions,
					specificFanPower: fields.specificFanPower,
					midHeightOfAirFlowPath: fields.midHeightOfAirFlowPath,
					backDraughtProtectionType: fields.backDraughtProtectionType,
					...(fields.backDraughtProtectionType !== "none" ? {
						airPathDiameter: fields.airPathDiameter,
					} : {}),
					associatedItemId: fields.associatedItemId,
					...(fields.hasAssociatedItem ? {
						hasAssociatedItem: fields.hasAssociatedItem,
					} : {
						hasAssociatedItem: false,
						pitch: fields.pitch,
						orientation: fields.orientation,
					}),
				};
				break;
		
			default: {
				const mvhrAssociatedItems = [
					...state.dwellingFabric.dwellingSpaceWalls.dwellingSpaceExternalWall.data,
					...state.dwellingFabric.dwellingSpaceRoofs.data,
					...state.dwellingFabric.dwellingSpaceWindows.data,
				];

				const intakeAssociatedItem = fields.associatedItemIdForIntake && fields.associatedItemIdForIntake !== "none"
					? mvhrAssociatedItems.find(x => x.data.id === fields.associatedItemIdForIntake)?.data
					: undefined;

				const exhaustAssociatedItem = fields.associatedItemIdForExhaust && fields.associatedItemIdForExhaust !== "none"
					? mvhrAssociatedItems.find(x => x.data.id === fields.associatedItemIdForExhaust)?.data
					: undefined;

				mechanicalVentilationItem = {
					...commonFields,
					typeOfMechanicalVentilationOptions: "MVHR",
					productReference: fields.productReference,
					mvhrLocation: fields.mvhrLocation,
					midHeightOfAirFlowPathForIntake: fields.midHeightOfAirFlowPathForIntake,
					orientationOfIntake: intakeAssociatedItem?.orientation ?? fields.orientationOfIntake,
					pitchOfIntake: intakeAssociatedItem?.pitch ?? fields.pitchOfIntake,
					midHeightOfAirFlowPathForExhaust: fields.midHeightOfAirFlowPathForExhaust,
					orientationOfExhaust: exhaustAssociatedItem?.orientation ?? fields.orientationOfExhaust,
					pitchOfExhaust: exhaustAssociatedItem?.pitch ?? fields.pitchOfExhaust,
					associatedItemIdForIntake: fields.associatedItemIdForIntake,
					associatedItemIdForExhaust: fields.associatedItemIdForExhaust,
					installedUnderApprovedScheme: fields.installedUnderApprovedScheme,
					associatedItemId: fields.associatedItemId,
					...(fields.hasAssociatedItem ? {
						hasAssociatedItem: fields.hasAssociatedItem,
					} : {
						hasAssociatedItem: false,
						pitch: fields.pitch,
						orientation: fields.orientation,
					}),
					...(fields.measuredFanPowerAndAirFlowRateKnown ? {
						measuredFanPowerAndAirFlowRateKnown: true,
						measuredAirFlowRate: fields.measuredAirFlowRate,
						measuredFanPower: fields.measuredFanPower,
					} : {
						measuredFanPowerAndAirFlowRateKnown: false,
					}),
					packagedProductReference,
				};
			}
		}

		mechanicalVentilation.data[index] = {
			data: mechanicalVentilationItem,
			complete: true,
		};

		mechanicalVentilation.complete = false;
	});

	navigateTo("/infiltration-and-ventilation/mechanical-ventilation");
};

autoSaveElementForm<MechanicalVentilationData>({
	model,
	storeData: store.infiltrationAndVentilation.mechanicalVentilation,
	defaultName: "Mechanical ventilation",
	onPatch: (state, newData, index) => {
		newData.data.id ??= id;
		state.infiltrationAndVentilation.mechanicalVentilation.data[index] = newData;
		state.infiltrationAndVentilation.mechanicalVentilation.complete = false;
	},
});

function updateMechanicalVentilation(type: keyof MechanicalVentilationData) {
	watch(() => model.value?.[type], (newMechanicalVentilationType, initialNechanicalVentilationType) => {
		if (model.value &&
			newMechanicalVentilationType !==
			initialNechanicalVentilationType && "productReference" in model.value
		) {
			model.value.productReference = "";
		}
	});
}

const { handleInvalidSubmit, errorMessages } = useErrorSummary();
</script>

<template>
	<Head>
		<Title>{{ title }}</Title>
	</Head>
	<h1 class="govuk-heading-l">
		{{ title }}
	</h1>
	<PackagedProductInset
		v-if="hasPackagedProduct(model!) && packagedProduct"
		:model="model"
		:packaged-product="packagedProduct"
		type="MVHR"
	/>
	<FormKit
		v-model="model"
		type="form"
		:actions="false"
		:incomplete-message="false"
		@submit="saveForm"
		@submit-invalid="handleInvalidSubmit"
	>
		<GovErrorSummary :error-list="errorMessages" test-id="mechanicalVentilationErrorSummary" />
		<FormKit
			id="name"
			type="govInputText"
			label="Name"
			help="Provide a name for this element so that it can be identified later"
			name="name"
			:validation-rules="{ uniqueName: uniqueName(mechanicalVentilationStoreData, { id }) }"
			validation="required | uniqueName"
			:validation-messages="{
				uniqueName: 'An element with this name already exists. Please enter a unique name.'
			}"
		/>	<template v-if="mounted">
			<FormKit
				id="typeOfMechanicalVentilationOptions"
				type="govRadios"
				:options="ventTypeOptions"
				label="Type of mechanical ventilation"
				name="typeOfMechanicalVentilationOptions"
				validation="required"
				data-field="InfiltrationVentilation.MechanicalVentilation.vent_type"
				:disabled="hasPackagedProduct(model!) && !!model.typeOfMechanicalVentilationOptions"
				@click="() => updateMechanicalVentilation('typeOfMechanicalVentilationOptions')"
			/>
			<FormKit
				v-if="model?.typeOfMechanicalVentilationOptions === 'MVHR'"
				id="selectMvhr"
				type="govPcdbProduct"
				label="Select a product"
				name="productReference"
				validation="required"
				help="Select the mechanical vent type from the PCDB using the button below"
				:selected-product-reference="'productReference' in model ? model.productReference : null"
				:selected-product-type="typeOfMechanicalVentilation.mvhr"
				:heat-source="model"
				:page-url="route.fullPath"
				:page-index="index"
				:disabled="hasPackagedProduct(model!)"
			/>

			<FormKit
				v-if="model?.typeOfMechanicalVentilationOptions === 'Centralised MV'"
				id="selectCentralisedMv"
				type="govPcdbProduct"
				label="Select a product"
				name="productReference"
				validation="required"
				help="Select the mechanical vent type from the PCDB using the button below"
				:selected-product-reference="'productReference' in model ? model.productReference : null"
				:selected-product-type="typeOfMechanicalVentilation.centralisedMv"
				:heat-source="model"
				:page-url="route.fullPath"
				:page-index="index"
			/>
			<FormKit
				v-if=" model?.typeOfMechanicalVentilationOptions === 'Centralised continuous MEV'"
				id="selectCentralisedContinuousMev"
				type="govPcdbProduct"
				label="Select a product"
				name="productReference"
				validation="required"
				help="Select the mechanical vent type from the PCDB using the button below"
				:selected-product-reference="'productReference' in model ? model.productReference : null"
				:selected-product-type="typeOfMechanicalVentilation.centralisedContinuousMev"
				:heat-source="model"
				:page-url="route.fullPath"
				:page-index="index"
			/>
			<FormKit
				v-if="model?.typeOfMechanicalVentilationOptions === 'Decentralised continuous MEV'"
				id="selectDecentralisedContinuousMev"
				type="govPcdbProduct"
				label="Select a product"
				name="productReference"
				validation="required"
				help="Select the mechanical vent type from the PCDB using the button below"
				:selected-product-reference="'productReference' in model ? model.productReference : null"
				:selected-product-type="typeOfMechanicalVentilation.decentralisedContinuousMev"
				:heat-source="model"
				:page-url="route.fullPath"
				:page-index="index"
			/>
	
			<template v-if="model?.typeOfMechanicalVentilationOptions === 'MVHR' || model?.typeOfMechanicalVentilationOptions === 'Centralised MV' ||model?.typeOfMechanicalVentilationOptions === 'Centralised continuous MEV'">
				<FormKit
					id="measuredFanPowerAndAirFlowRateKnown"
					type="govBoolean"
					label="Do you know the measured fan power and air flow rate?"
					name="measuredFanPowerAndAirFlowRateKnown"
					validation="required"
				/>
				<template v-if="('measuredFanPowerAndAirFlowRateKnown' in model && model.measuredFanPowerAndAirFlowRateKnown)">
					<FormKit
						id="measuredFanPower"
						type="govInputWithSuffix"
						label="Measured fan power"
						suffix-text="W"
						name="measuredFanPower"
						validation="required | number"
					/>
					<FormKit
						id="measuredAirFlowRate"
						type="govInputWithSuffix"
						label="Measured air flow rate"
						suffix-text="litres per second"
						name="measuredAirFlowRate"
						validation="required | number"
					/>
				</template>
			</template>
			<template v-if="model?.typeOfMechanicalVentilationOptions === 'Intermittent MEV'">
				<FormKit
					id="specificFanPower"
					type="govInputWithSuffix"
					label="Specific fan power"
					suffix-text="W/(l/s)"
					name="specificFanPower"
					validation="required | number"
				/>
			</template>
			<FormKit
				id="airFlowRate"
				name="airFlowRate"
				label="Design air flow rate"
				help="Enter the required design air flow rate that will be supplied to or extracted from the ventilation zone by the system. Typically between 10 and 50 l/s."
				type="govInputWithUnit"
				:unit="litrePerSecond"
				validation="required"
				data-field="InfiltrationVentilation.MechanicalVentilation.design_outdoor_air_flow_rate"
			/>
			<template v-if="model?.typeOfMechanicalVentilationOptions === 'Intermittent MEV'">
				<FormKit
					id="backDraughtProtectionType"
					type="govRadios"
					:options="backDraughtProtectionOptions"
					label="Type of back draught protection"
					help="Extract fans usually have a damper or flap that closes when the fan is off, to stop outside air blowing back in. Select the type fitted."
					name="backDraughtProtectionType"
					validation="required"
				/>
			</template>
			<template v-if="model?.typeOfMechanicalVentilationOptions === 'MVHR' || model?.typeOfMechanicalVentilationOptions === 'Centralised MV'">
				<FormKit
					id="mvhrLocation"
					:key="model?.typeOfMechanicalVentilationOptions"
					type="govRadios"
					:options="mvhrLocationOptions"
					:label="mvhrLocationLabel"
					:help="mvhrLocationHint"
					name="mvhrLocation"
					validation="required"
					data-field="InfiltrationVentilation.MechanicalVentilation.mvhr_location"
				/>
				<FormKit
					v-if="associatedItemOptions.length"
					id="associatedItemId"
					type="govRadios"
					:options="new Map(associatedItemOptions)"
					label="Wall, roof or window that the vent is in"
					help="This should have the same orientation and pitch as the vent"
					name="associatedItemId"
					validation="required"
				/>
				<template v-if="associatedItemOptions.length <= 1 || (model && 'associatedItemId' in model && model.associatedItemId === 'none')">
					<FieldsPitch label="Pitch of vent" help="Enter the tilt angle of the external surface of the vent. 0° means the external surface is facing up like ceilings, and 180° means the external surface is facing down like floors." />
					<FieldsOrientation label="Orientation of vent" help="Enter the orientation of the vent's external surface" />
				</template>
				<FormKit
					v-if="mvhrAssociatedItemOptions.length"
					id="associatedItemIdForIntake"
					type="govRadios"
					:options="new Map(mvhrAssociatedItemOptions)"
					label="Wall, roof or window that the intake is in"
					help="This should have the same orientation and pitch as the vent that takes in air"
					name="associatedItemIdForIntake"
					validation="required"
				/>
				<template v-if="mvhrAssociatedItemOptions.length <= 1 || (model && 'associatedItemIdForIntake' in model && model.associatedItemIdForIntake === 'none')">
					<FieldsOrientation
						id="orientationOfIntake"
						name="orientationOfIntake"
						label="Orientation of intake"
						help="Enter the orientation of the vent which takes in air. This should be the same orientation as the wall, window or roof that the intake vent is situated in."
						data-field="InfiltrationVentilation.MechanicalVentilation.orientation_of_intake"
					/>
					<FieldsPitch
						id="pitchOfIntake"
						name="pitchOfIntake"
						label="Pitch of intake"
						help="Enter the pitch of the vent which takes in air. 0° means the external surface is facing up like ceilings, and 180° means the external surface is facing down like floors."
						data-field="InfiltrationVentilation.MechanicalVentilation.pitch_of_intake"
					/>
				</template>
				<FormKit
					v-if="mvhrAssociatedItemOptions.length"
					id="associatedItemIdForExhaust"
					type="govRadios"
					:options="new Map(mvhrAssociatedItemOptions)"
					label="Wall, roof or window that the exhaust is in"
					help="This should have the same orientation and pitch as the exhaust vent"
					name="associatedItemIdForExhaust"
					validation="required"
				/>
				<template v-if="mvhrAssociatedItemOptions.length <= 1 || (model && 'associatedItemIdForExhaust' in model && model.associatedItemIdForExhaust === 'none')">
					<FieldsOrientation
						id="orientationOfExhaust"
						name="orientationOfExhaust"
						label="Orientation of exhaust"
						help="Enter the orientation of the exhaust vent. This should be the same orientation as the wall, window or roof that the exhaust vent is situated in."
						data-field="InfiltrationVentilation.MechanicalVentilation.orientation_of_exhaust"
					/>
					<FieldsPitch
						id="pitchOfExhaust"
						name="pitchOfExhaust"
						label="Pitch of exhaust"
						help="Enter the pitch of the exhaust vent. 0° means the external surface is facing up like ceilings, and 180° means the external surface is facing down like floors."
						data-field="InfiltrationVentilation.MechanicalVentilation.pitch_of_exhaust"
					/>
				</template>
				<FormKit
					id="midHeightOfAirFlowPathForIntake"
					type="govInputWithSuffix"
					label="Mid-height of air flow path for intake"
					suffix-text="m"
					help="Enter the mid-height of the path through which the air flows in the intake, measured from the bottom of the ventilation zone to the middle of the intake"
					name="midHeightOfAirFlowPathForIntake"
					validation="required | min:0"
					data-field="InfiltrationVentilation.MechanicalVentilation.mid_height_of_air_flow_path_for_intake">
					<FieldsMidHeightOfAirflowPathGuidance />
				</FormKit>
				<FormKit
					id="midHeightOfAirFlowPathForExhaust"
					type="govInputWithSuffix"
					label="Mid-height of air flow path for exhaust"
					suffix-text="m"
					help="Enter the mid-height of the path through which the air flows in the exhaust, measured from the bottom of the ventilation zone to the middle of the exhaust"
					name="midHeightOfAirFlowPathForExhaust"
					validation="required | min:0"
					data-field="InfiltrationVentilation.MechanicalVentilation.mid_height_of_air_flow_path_for_exhaust">
					<FieldsMidHeightOfAirflowPathGuidance />
				</FormKit>
			</template>
			<template v-if="model?.typeOfMechanicalVentilationOptions === 'Decentralised continuous MEV'">
				<FormKit
					id="installationType"
					type="govRadios"
					:options="installationTypeOptions"
					label="Where is the vent installed?"
					name="installationType"
					validation="required"
				/>
				<FormKit
					id="installationLocation"
					type="govRadios"
					:options="installationLocationOptions"
					label="Room where the vent is installed"
					name="installationLocation"
					validation="required"
				/>
			</template>
			<template v-if="model?.typeOfMechanicalVentilationOptions !== 'MVHR' && model?.typeOfMechanicalVentilationOptions !== 'Centralised MV'">				<FormKit
					v-if="associatedItemOptions.length > 1"
					id="associatedItemId"
					type="govRadios"
					:options="new Map(associatedItemOptions)"
					label="Associated wall, roof or window"
					help="Select the wall, roof or window that this vent is in. It should have the same orientation and pitch as the vent."
					name="associatedItemId"
					validation="required"
				/>
				<template v-if="associatedItemOptions.length <= 1 || (model && 'associatedItemId' in model && model.associatedItemId === 'none')">
					<FieldsPitch label="Pitch of vent" help="Enter the tilt angle of the external surface of the vent. 0° means the external surface is facing up like ceilings, and 180° means the external surface is facing down like floors." />
					<FieldsOrientation label="Orientation of vent" help="Enter the orientation of the vent's external surface" />
				</template>
				<FormKit
					id="midHeightOfAirFlowPath"
					type="govInputWithSuffix"
					label="Mid-height of airflow path"
					help="Enter the height from the ventilation zone base height to the midpoint where the air flows through the vent"
					suffix-text="m"
					name="midHeightOfAirFlowPath"
					validation="required | number"
				/>
				<FormKit
					v-if="model?.typeOfMechanicalVentilationOptions === 'Intermittent MEV' && 'backDraughtProtectionType' in model && model.backDraughtProtectionType && model.backDraughtProtectionType !== 'none'"
					id="airPathDiameter"
					type="govRadios"
					:options="airPathDiameterOptions"
					value-type="number"
					label="Diameter of air path"
					help="This is the nominal size of the connection to the duct, usually stated in the product data"
					name="airPathDiameter"
					validation="required"
				>
					<GovDetails summary-text="Help with this input">
						<p class="govuk-body">If the size information is not stated in the product data or on the fan itself, it may need to be measured.</p>
						<p class="govuk-body">To measure the diameter, measure the outside diameter of the spigot where the duct connects to the fan.</p>
						<p class="govuk-body">If the size is not 100 mm or 150 mm, pick the closest size.</p>
					</GovDetails>
				</FormKit>
			</template>
			<template
				v-if="model?.typeOfMechanicalVentilationOptions === 'Centralised continuous MEV' 
					|| model?.typeOfMechanicalVentilationOptions === 'Decentralised continuous MEV' 
					|| model?.typeOfMechanicalVentilationOptions === 'MVHR'
					|| model?.typeOfMechanicalVentilationOptions === 'Centralised MV'"
			>
				<FormKit
					id="installedUnderApprovedScheme"
					type="govBoolean"
					label="Is the vent installed under an approved installation scheme?"
					name="installedUnderApprovedScheme"
					validation="required"
				/>
			</template>
		</template>

		<div class="govuk-button-group">
			<FormKit type="govButton" label="Save and mark as complete" test-id="saveAndComplete" :ignore="true" />
			<GovButton :href="getUrl('mechanicalVentilation')" secondary>Save progress</GovButton>
		</div>
	</FormKit>
</template>
