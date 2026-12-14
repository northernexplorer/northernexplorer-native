import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminOrderDetails = lazy(() => import('~/system/AdminOrderDetails').then(module => ({default: module.AdminOrderDetails})));
const AdminSidebar = lazy(() => import('~/system/AdminSidebar').then(module => ({default: module.AdminSidebar})));

export default function () {
	return <Layout Content={AdminOrderDetails} title="Order" displayTitle={false} sidebar={[AdminSidebar]} />;
}
