export const m20261215: string[] = [
	`alter table "product"
		add column "weight" double precision not null default 0,
		add constraint "product_weight_check" check ("weight" >= 0 and "weight" < 'Infinity'::double precision);`,
	`alter table "point_of_interest" alter column "rating" type double precision using "rating"::double precision;`,
	`update "point_of_interest" set "rating" = (
		select round(avg("review"."rating") * 2) / 2
		from "review"
		where "review"."point_of_interest_id" = "point_of_interest"."id" and "review"."status" = 'Approved'
	);`,
];
