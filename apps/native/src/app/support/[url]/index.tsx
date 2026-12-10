import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const SupportDetails = lazy(() => import('~/system/SupportDetails').then(module => ({default: module.SupportDetails})));

export default function () {
	return <Layout Content={SupportDetails} title="Support Details" displayTitle={false} contentOwnsBrowserTitle />;
}
