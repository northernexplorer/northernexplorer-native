import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const PendingImages = lazy(() => import('~/location/PendingImages').then(module => ({default: module.PendingImages})));

export default function () {
	return <Layout Content={PendingImages} title="Pending Images" displayTitle />;
}
