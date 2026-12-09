import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Organizations = lazy(() => import('~/location/Organizations').then(module => ({default: module.Organizations})));

export default function () {
	return <Layout Content={Organizations} title="Organizations" displayTitle />;
}
