import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminRates = lazy(() => import('~/system/AdminRates').then(module => ({default: module.AdminRates})));
const AdminSidebar = lazy(() => import('~/system/AdminSidebar').then(module => ({default: module.AdminSidebar})));

export default function () {
	return <Layout Content={AdminRates} title="Manage Rates" displayTitle sidebar={[AdminSidebar]} />;
}
