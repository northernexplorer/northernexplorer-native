export const m20261215g: string[] = [
	`create table "discount_code" (
		"id" uuid not null,
		"code" text not null,
		"kind" text not null,
		"target" text not null,
		"value" double precision not null,
		constraint "discount_code_pkey" primary key ("id"),
		constraint "discount_code_code_unique" unique ("code"),
		constraint "discount_code_code_check" check (length(trim("code")) > 0 and "code" = trim("code")),
		constraint "discount_code_kind_check" check ("kind" in ('percentage', 'fixed')),
		constraint "discount_code_target_check" check ("target" in ('product', 'shipping')),
		constraint "discount_code_value_check" check ("value" > 0 and "value" < 'Infinity'::double precision and ("kind" <> 'percentage' or "value" <= 100))
	);`,
];
