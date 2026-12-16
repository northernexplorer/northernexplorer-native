import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminRateCreate = lazy(() => import('~/system/AdminRateCreate').then(module => ({default: module.AdminRateCreate})));

export default function () {
	return <Layout Content={AdminRateCreate} title="Add Rate" displayTitle />;
}
