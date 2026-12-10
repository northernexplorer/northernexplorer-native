import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminArticles = lazy(() => import('~/system/AdminArticles').then(module => ({default: module.AdminArticles})));

export default function () {
	return <Layout Content={AdminArticles} title="Manage Articles" displayTitle />;
}
