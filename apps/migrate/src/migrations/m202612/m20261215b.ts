export const m20261215b: string[] = [
	`alter table "store_order" drop constraint "store_order_status_check";
	alter table "store_order" add constraint "store_order_status_check" check ("status" in ('Pending', 'Paid', 'Shipped', 'Complete', 'Canceled'));`,
];
