export const m20261215b: string[] = [
	`update "point_of_interest" set "rating" = (
		select round(avg("review"."rating"::numeric) * 2) / 2.0
		from "review"
		where "review"."point_of_interest_id" = "point_of_interest"."id" and "review"."status" = 'Approved'
	);`,
];
