export const m20261214b: string[] = [
	`alter table "store_order" add column "status" varchar(255) not null default 'Pending';
	alter table "store_order" add constraint "store_order_status_check" check ("status" in ('Pending', 'Paid', 'Shipped', 'Complete'));`,
];
