export enum StatusEnum {
	InStock = 'In Stock',
	Unavailable = 'Unavailable',
	BackOrder = 'Back Order',
	ComingSoon = 'Coming Soon',
}

export type ProductType = {
	id: string;
	name: string;
	description: string;
	price: string;
	imageUrl: string | null;
	status: StatusEnum;
	inventoryCount: number;
	/** Weight in grams; 0 indicates an unknown weight. */
	weight: number;
};

export type ProductPayload = Omit<ProductType, 'id'>;

export const ProductController = {
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as ProductType[],
	},
	create: {
		params: {} as ProductPayload,
		response: null as unknown as ProductType,
	},
	edit: {
		params: {} as ProductPayload & {id: string},
		response: null as unknown as ProductType,
	},
	delete: {
		params: {} as {id: string},
		response: null as unknown as {success: boolean},
	},
};
