import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const DraftPointOfInterests = lazy(() => import('~/location/DraftPointOfInterests').then(module => ({default: module.DraftPointOfInterests})));

export default function () {
	return <Layout Content={DraftPointOfInterests} title="Draft Point of Interests" displayTitle />;
}
