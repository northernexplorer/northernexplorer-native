export enum DiscountKind {
	Percentage = 'percentage',
	Fixed = 'fixed',
}

export enum DiscountTarget {
	Product = 'product',
	Shipping = 'shipping',
}

export type DiscountCodeType = {
	id: string;
	code: string;
	kind: DiscountKind;
	target: DiscountTarget;
	value: number;
	limit: number | null;
	uses: number;
};

export type DiscountCodePayload = Omit<DiscountCodeType, 'id' | 'limit' | 'uses'> & {limit?: number | null};

export const DiscountCodeController = {
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as DiscountCodeType[],
	},
	create: {
		params: {} as DiscountCodePayload,
		response: null as unknown as DiscountCodeType,
	},
};
