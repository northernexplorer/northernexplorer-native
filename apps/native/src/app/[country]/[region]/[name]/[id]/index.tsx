import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PointOfInterestDetails = lazy(() =>
	import('~/location/PointOfInterestDetails').then(module => ({
		default: module.PointOfInterestDetails,
	})),
);

export default function () {
	return <Layout Content={PointOfInterestDetails} title="Point of Interest Details" displayTitle={false} contentOwnsBrowserTitle />;
}
