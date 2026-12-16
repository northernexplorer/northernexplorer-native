export const m20261215b: string[] = [
	`alter table "store_order" drop constraint "store_order_status_check";
	alter table "store_order" add constraint "store_order_status_check" check ("status" in ('Pending', 'Paid', 'Shipped', 'Complete', 'Canceled'));`,
	`update "point_of_interest" set "rating" = (
		select round(avg("review"."rating"::numeric) * 2) / 2.0
		from "review"
		where "review"."point_of_interest_id" = "point_of_interest"."id" and "review"."status" = 'Approved'
	);`,
];
