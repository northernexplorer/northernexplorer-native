import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Countries = lazy(() => import('~/location/Countries').then(module => ({default: module.Countries})));

export default function () {
	return <Layout Content={Countries} title="Countries" displayTitle />;
}
