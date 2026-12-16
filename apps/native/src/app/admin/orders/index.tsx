import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminOrders = lazy(() => import('~/system/AdminOrders').then(module => ({default: module.AdminOrders})));
const AdminSidebar = lazy(() => import('~/system/AdminSidebar').then(module => ({default: module.AdminSidebar})));

export default function () {
	return <Layout Content={AdminOrders} title="Orders" displayTitle sidebar={[AdminSidebar]} />;
}
