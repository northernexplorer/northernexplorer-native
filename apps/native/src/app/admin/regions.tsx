import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Regions = lazy(() => import('~/location/Regions').then(module => ({default: module.Regions})));

export default function () {
	return <Layout Content={Regions} title="Regions" displayTitle />;
}
