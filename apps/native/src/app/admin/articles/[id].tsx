import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminArticleEdit = lazy(() => import('~/system/AdminArticleEdit').then(module => ({default: module.AdminArticleEdit})));

export default function () {
	return <Layout Content={AdminArticleEdit} title="Edit Article" displayTitle contentOwnsBrowserTitle />;
}
