export const m20261215h: string[] = [
	`alter table "cart" add column "discount_code_id" uuid null references "discount_code" ("id") on delete set null;`,
	`alter table "store_order" add column "discount" double precision not null default 0,
		add column "discount_code" text null,
		add column "discount_kind" text null,
		add column "discount_target" text null,
		add column "discount_value" double precision null;`,
];
