export const m20261215: string[] = [
	`alter table "product"
		add column "weight" double precision not null default 0,
		add constraint "product_weight_check" check ("weight" >= 0 and "weight" < 'Infinity'::double precision);`,
];
