import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PendingReview = lazy(() => import('~/location/PendingReview').then(module => ({default: module.PendingReview})));

export default function () {
	return <Layout Content={PendingReview} title="Pending Review" displayTitle contentOwnsBrowserTitle />;
}
