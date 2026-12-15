import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminDiscountCodeCreate = lazy(() => import('~/system/AdminDiscountCodeCreate').then(module => ({default: module.AdminDiscountCodeCreate})));

export default function () {
	return <Layout Content={AdminDiscountCodeCreate} title="Add Discount Code" displayTitle />;
}
