import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PointOfInterestEdit = lazy(() => import('~/location/PointOfInterestEdit').then(module => ({default: module.PointOfInterestEdit})));

export default function () {
	return <Layout Content={PointOfInterestEdit} title="Edit Point of Interest" displayTitle={false} contentOwnsBrowserTitle />;
}
