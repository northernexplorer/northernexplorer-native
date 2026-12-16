import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminProductCreate = lazy(() => import('~/system/AdminProductForm').then(module => ({default: module.AdminProductCreate})));

export default function () {
	return <Layout Content={AdminProductCreate} title="Add Product" displayTitle contentOwnsBrowserTitle />;
}
