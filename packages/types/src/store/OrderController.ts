export enum OrderStatusEnum {
	Pending = 'Pending',
	Paid = 'Paid',
	Shipped = 'Shipped',
	Complete = 'Complete',
}

export type OrderItemType = {
	id: string;
	productId: string;
	name: string;
	description: string;
	price: string;
	currencyCode: string;
	imageUrl: string | null;
	quantity: number;
};

export type OrderType = {
	id: string;
	status: OrderStatusEnum;
	createdAt: Date;
	purchaser: {id: string; firstName: string; lastName: string; username: string; email: string};
	items: OrderItemType[];
};

export const OrderController = {
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as OrderType[],
	},
	updateStatus: {
		params: {} as {id: string; status: OrderStatusEnum},
		response: {} as {success: boolean},
	},
};
