export const m20261202: string[] = [
	`alter table "point_of_interest_list" add column "icon" text not null default 'bookmark-outline';`,
	`update "point_of_interest_list" set "icon" = 'star-outline' where "is_default" = true;`,
];
