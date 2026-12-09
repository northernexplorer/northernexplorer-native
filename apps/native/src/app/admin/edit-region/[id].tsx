import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const RegionEdit = lazy(() => import('~/location/RegionEdit').then(module => ({default: module.RegionEdit})));

export default function () {
	return <Layout Content={RegionEdit} title="Edit Region" displayTitle contentOwnsBrowserTitle />;
}
