export const m20261215c: string[] = [
	`alter table "store_order" drop constraint "store_order_status_check";
	update "store_order" set "status" = 'Delivered' where "status" = 'Complete';
	alter table "store_order" add constraint "store_order_status_check" check ("status" in ('Pending', 'Paid', 'Shipped', 'Delivered', 'Canceled'));`,
];
