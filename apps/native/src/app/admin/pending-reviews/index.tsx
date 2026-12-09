import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PendingReviews = lazy(() => import('~/location/PendingReviews').then(module => ({default: module.PendingReviews})));

export default function () {
	return <Layout Content={PendingReviews} title="Pending Reviews" displayTitle />;
}
