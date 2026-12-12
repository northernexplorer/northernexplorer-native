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
	currencyCode: string;
	imageUrl: string | null;
	status: StatusEnum;
	inventoryCount: number;
};

export const ProductController = {
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as ProductType[],
	},
};
