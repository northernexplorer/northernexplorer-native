import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PublishedPointOfInterests = lazy(() =>
	import('~/location/PublishedPointOfInterests').then(module => ({default: module.PublishedPointOfInterests})),
);

export default function () {
	return <Layout Content={PublishedPointOfInterests} title="Published Point of Interests" displayTitle />;
}
