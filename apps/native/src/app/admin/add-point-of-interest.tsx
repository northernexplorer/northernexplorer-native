import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PointOfInterestAdd = lazy(() => import('~/location/PointOfInterestAdd').then(module => ({default: module.PointOfInterestAdd})));

export default function () {
	return <Layout Content={PointOfInterestAdd} title="Add Point of Interest" displayTitle />;
}
