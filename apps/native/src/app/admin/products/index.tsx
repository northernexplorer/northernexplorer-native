import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminProducts = lazy(() => import('~/system/AdminProducts').then(module => ({default: module.AdminProducts})));

export default function () {
	return <Layout Content={AdminProducts} title="Manage Products" displayTitle />;
}
