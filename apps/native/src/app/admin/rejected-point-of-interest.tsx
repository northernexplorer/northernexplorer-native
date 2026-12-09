import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const RejectedPointOfInterests = lazy(() =>
	import('~/location/RejectedPointOfInterests').then(module => ({default: module.RejectedPointOfInterests})),
);

export default function () {
	return <Layout Content={RejectedPointOfInterests} title="Rejected Point of Interests" displayTitle />;
}
