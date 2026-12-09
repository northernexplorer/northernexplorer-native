import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ReportDetails = lazy(() => import('~/system/ReportDetails').then(module => ({default: module.ReportDetails})));

export default function () {
	return <Layout Content={ReportDetails} title="Report Details" displayTitle contentOwnsBrowserTitle />;
}
