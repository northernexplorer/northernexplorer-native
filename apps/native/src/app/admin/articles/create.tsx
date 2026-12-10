import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminArticleCreate = lazy(() => import('~/system/AdminArticleCreate').then(module => ({default: module.AdminArticleCreate})));

export default function () {
	return <Layout Content={AdminArticleCreate} title="Add Article" displayTitle />;
}
