import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminArticleCategoryEdit = lazy(() => import('~/system/AdminArticleCategoryForm').then(module => ({default: module.AdminArticleCategoryEdit})));

export default function () {
	return <Layout Content={AdminArticleCategoryEdit} title="Edit Category" displayTitle contentOwnsBrowserTitle />;
}
