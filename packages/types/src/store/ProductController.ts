export type ProductType = {
	id: string;
	name: string;
	description: string;
	price: string;
	currencyCode: string;
	imageUrl: string | null;
};

export const ProductController = {
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as ProductType[],
	},
};
