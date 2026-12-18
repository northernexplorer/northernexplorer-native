export const m20261218a: string[] = [
	`update "discount_code" set "limit" = 2147483647 where "limit" is null;`,
	`alter table "discount_code" alter column "limit" set not null;`,
];
