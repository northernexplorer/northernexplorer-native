export enum RateTypeEnum {
	Shipping = 'shipping',
	GST = 'GST',
}

export type RateType = {
	id: string;
	type: RateTypeEnum;
	rate: number;
	effectiveDate: Date;
};

export const RateController = {
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as RateType[],
	},
	create: {
		params: {} as Omit<RateType, 'id'>,
		response: null as unknown as RateType,
	},
};
