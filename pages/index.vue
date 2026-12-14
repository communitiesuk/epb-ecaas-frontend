<script setup lang="ts">
import dayjs from "dayjs";
import type { SchemaJsonApiOnePointOneError } from "~/schema/generated";
import { lastExportDateCookieName } from "~/utils/exportDate";

const title = "Check Part L building compliance";
	
const page = usePage();
const store = useEcaasStore();
store.revalidate();

const { createTaskList } = useTaskList();
const taskList = createTaskList(page);
const calculateError = ref<SchemaJsonApiOnePointOneError[] | string | boolean | undefined>();

const showLoadingIndicator = ref(false);

const showLoading = () => {
	setPageLayout("default", {
		sidebar: false,
	});

	showLoadingIndicator.value = true;
};
const hideLoading = () => {
	setPageLayout("default", {
		sidebar: true,
	});
	
	showLoadingIndicator.value = false;
};

const lastExportDateCookie = useCookie(lastExportDateCookieName);
const exportDate = lastExportDateCookie.value ? dayjs(lastExportDateCookie.value) : undefined;

const handleCalculateError = (errors?: SchemaJsonApiOnePointOneError[] | string | boolean) => {
	calculateError.value = errors;
};

const firstError = computed(() => {
	if (Array.isArray(calculateError.value) && calculateError.value.length > 0) {
		return calculateError.value[0];
	}
	return null;
});

const isMappingError = computed(() =>
	firstError.value?.id === "mappingError",
);

</script>

<template>
	<Head>
		<Title>{{ title }}</Title>
	</Head>
	<div v-show="!showLoadingIndicator">
		<div v-if="calculateError">
			<GovErrorSummary
				:title="isMappingError ? 'There is a problem' : `Sorry, there's been an error`"
				class-name="govuk-!-margin-bottom-5"
				test-id="resultErrorSummary"
			>
				<p
					v-if="!isMappingError"
					class="govuk-body govuk-!-margin-bottom-2"
				>
					We have noted an unexpected error with the service and we will look into resolving it.
				</p>

				<p
					v-if="firstError?.detail"
					class="govuk-body govuk-!-margin-bottom-2"
				>
					{{ firstError.detail }}
				</p>

				<p
					v-if="!isMappingError && firstError?.id"
					class="govuk-body"
				>
					Error ID: {{ firstError.id }}
				</p>
			</GovErrorSummary>
		</div>
		<NotificationsBanner />
		<h1 class="govuk-heading-l">{{ title }}</h1>
		<GovTaskList :items="taskList" />
		<p v-if="exportDate" class="govuk-body last-export govuk-!-margin-top-5">This calculation was exported on the {{ exportDate.format('DD/MM/YYYY') }} at {{ exportDate.format('HH:mm') }}.</p>
		<div class="govuk-!-margin-top-8">
			<ClientOnly>
				<CalculateButton @loading="showLoading" @stop-loading="hideLoading" @error="handleCalculateError" />
				<!--<CalculateButtonDryRun @loading="showLoading" @stop-loading="hideLoading" @error="handleCalculateError" />-->
			</ClientOnly>
		</div>
		<div class="govuk-!-margin-top-1 govuk-button-group">
			<GovButton secondary href="/export">Export</GovButton>
			<GovButton secondary href="/import">Import</GovButton>
			<GovButton secondary href="/clear-data">Clear data</GovButton>
			<GovButton secondary href="/change-orientation">Change orientation</GovButton>
		</div>
	</div>
	<div v-show="showLoadingIndicator">
		<LoadingIndicator>Loading results</LoadingIndicator>
	</div>
</template>

<style lang="scss" scoped>
@use "sass:map";

.last-export {
	// use suggested replacement colour for removed dark-grey for GOV.UK Frontend 6.0
	color: #484949;
}
.govuk-error-summary {
  overflow-wrap: break-word;
  white-space: normal;
}

</style>