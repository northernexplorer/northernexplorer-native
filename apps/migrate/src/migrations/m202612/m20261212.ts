export const m20261212: string[] = [
	`alter table "product"
		add column "status" text not null default 'Coming Soon',
		add column "inventory_count" integer not null default 0,
		add constraint "product_status_check" check ("status" in ('In Stock', 'Unavailable', 'Back Order', 'Coming Soon')),
		add constraint "product_inventory_count_check" check ("inventory_count" >= 0);`,
];
