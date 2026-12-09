import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Admin = lazy(() => import('~/system/Admin').then(module => ({default: module.Admin})));
const AdminSidebar = lazy(() => import('~/system/AdminSidebar').then(module => ({default: module.AdminSidebar})));

export default function () {
	return <Layout Content={Admin} title="Admin Dashboard" displayTitle subtitle="System Overview & Overview Metrics" sidebar={[AdminSidebar]} />;
}
