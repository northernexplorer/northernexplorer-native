export type CartItemType = {
	productId: string;
	quantity: number;
};

export type CartType = {
	userId: string;
	items: CartItemType[];
	discountCode: string | null;
};

export type CheckoutPricing = {
	subtotal: number;
	shipping: number;
	discount: number;
	gst: number;
	total: number;
	totalWeightGrams: number;
	shippingRate: number;
	gstRate: number;
};

export type CartGetResponse = CartType & {pricing: CheckoutPricing | null};
