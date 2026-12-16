export const m20261216: string[] = [
	`alter table "user" drop constraint "user_roles_check";`,
	`alter table "user" add constraint "user_roles_check" check ("roles" <@ array['Admin'::text, 'FeaturePreview'::text]);`,
];
