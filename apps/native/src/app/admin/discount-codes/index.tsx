import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminDiscountCodes = lazy(() => import('~/system/AdminDiscountCodes').then(module => ({default: module.AdminDiscountCodes})));
const AdminSidebar = lazy(() => import('~/system/AdminSidebar').then(module => ({default: module.AdminSidebar})));

export default function () {
	return <Layout Content={AdminDiscountCodes} title="Manage Discount Codes" displayTitle sidebar={[AdminSidebar]} />;
}
