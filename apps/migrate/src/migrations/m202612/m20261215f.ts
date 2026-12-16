export const m20261215f: string[] = [
	`alter table "store_order"
		add column "subtotal" double precision null,
		add column "shipping" double precision null,
		add column "gst" double precision null,
		add column "total" double precision null,
		add column "total_weight_grams" double precision null,
		add column "shipping_rate" double precision null,
		add column "gst_rate" double precision null;`,
];
