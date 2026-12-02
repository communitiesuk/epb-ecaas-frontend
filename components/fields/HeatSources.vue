<script setup lang="ts">
import { getUrl, type EcaasFormList, type HeatSourceData } from "#imports";

export type HeatSourceToExclude = "AirToAirHeatPump";

function filterHeatSources(heatSources: EcaasFormList<HeatSourceData>["data"], exclude?: HeatSourceToExclude[]) {
	if (exclude?.includes("AirToAirHeatPump")) {
		return heatSources.filter(({ data }) => {
			if (data == undefined) return false;
			if (data.typeOfHeatSource === "heatPump" && "typeOfHeatPump" in data && data.typeOfHeatPump === "airSource") {
				return data.sinkType !== "Air";
			}
			return true;
		});
	}
	return heatSources;
}

const props = defineProps<{
	id: string;
	name: string;
	label: string;
	help?: string;
	validation?: string;
	validationRules?: Record<string, (node: FormKitNode) => boolean>;
	validationMessages?: Record<string, string>;
	dataField?: string;
	exclude?: HeatSourceToExclude[];
}>();

const store = useEcaasStore();

const { heatSource } = store.spaceHeating;

const heatSources = filterHeatSources(heatSource.data, props.exclude)
	.map(x => [x.data.id, x.data.name] as [string, string]);
</script>

<template>
	<ClientOnly>
		<FormKit
			:id="id"
			type="govRadios"
			:options="new Map(heatSources)"
			:label="label"
			:help="help"
			:name="name"
			:validation="validation ?? 'required'"
			:validation-rules="validationRules"
			:validation-messages="validationMessages"
			:data-field="dataField">
			<div v-if="!heatSources.length"
			>
				<p class="govuk-error-message">{{ heatSource.data.length ? 'No compatible heat sources added' : 'No heat sources added' }}</p>
				<NuxtLink :to="getUrl('heatSourceCreate')" class="govuk-link gov-radios-add-link">
					Click here to add a heat source
				</NuxtLink>
			</div>
			<slot />
		</FormKit>
	</ClientOnly>
</template>