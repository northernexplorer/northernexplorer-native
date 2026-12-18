import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminTopExplorers = lazy(() => import('~/system/AdminTopExplorers').then(module => ({default: module.AdminTopExplorers})));

export default function () {
	return <Layout Content={AdminTopExplorers} title="Top Explorer Report" displayTitle />;
}
