import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminProductEdit = lazy(() => import('~/system/AdminProductForm').then(module => ({default: module.AdminProductEdit})));

export default function () {
	return <Layout Content={AdminProductEdit} title="Edit Product" displayTitle contentOwnsBrowserTitle />;
}
