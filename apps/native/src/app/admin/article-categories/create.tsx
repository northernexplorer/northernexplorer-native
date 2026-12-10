import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminArticleCategoryCreate = lazy(() =>
	import('~/system/AdminArticleCategoryForm').then(module => ({default: module.AdminArticleCategoryCreate})),
);

export default function () {
	return <Layout Content={AdminArticleCategoryCreate} title="Add Category" displayTitle contentOwnsBrowserTitle />;
}
