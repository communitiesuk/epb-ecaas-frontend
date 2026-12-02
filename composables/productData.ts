import type { Product } from "~/pcdb/pcdb.types";

export async function useProductData(id: string, clientOnly?: boolean) {
	// useFetch can't be awaited once a component has mounted, so event handlers must use $fetch
	// [NUXT_E3003] `useAsyncData`/`useFetch` was called after the component had already mounted
	if (clientOnly) {
		return await $fetch<Product | undefined>(`/api/products/${id}`);
	}

	const { data } = await useFetch(`/api/products/${id}`);
	return data.value as Product | undefined;
}

export async function useProductDetails(id: string, testDataId?: string): Promise<Product | undefined> {
	const { data: { value: data } } = await useFetch(`/api/products/${id}/details`, {
		query: {
			testDataId,
		},
	});

	return data;
}