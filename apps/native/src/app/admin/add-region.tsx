import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const RegionAdd = lazy(() => import('~/location/RegionAdd').then(module => ({default: module.RegionAdd})));

export default function () {
	return <Layout Content={RegionAdd} title="Add Region" displayTitle />;
}
