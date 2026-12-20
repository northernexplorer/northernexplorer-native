export const m20261218: string[] = [
	`alter table "discount_code" add column "limit" integer null check ("limit" > 0),
		add column "uses" integer not null default 0 check ("uses" >= 0),
		add column "version" integer not null default 1;`,
	`update "discount_code" d set "uses" = (select count(*) from "store_order" o where upper(o."discount_code") = d."code");`,
];
