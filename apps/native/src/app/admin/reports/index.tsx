import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AllReports = lazy(() => import('~/system/AllReports').then(module => ({default: module.AllReports})));

export default function () {
	return <Layout Content={AllReports} title="Reports Management" displayTitle />;
}
