import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminArticleCategories = lazy(() => import('~/system/AdminArticleCategories').then(module => ({default: module.AdminArticleCategories})));

export default function () {
	return <Layout Content={AdminArticleCategories} title="Manage Article Categories" displayTitle />;
}
