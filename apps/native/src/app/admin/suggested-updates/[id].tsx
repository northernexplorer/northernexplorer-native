import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const SuggestedUpdateDetails = lazy(() => import('~/location/SuggestedUpdateDetails').then(module => ({default: module.SuggestedUpdateDetails})));

export default function () {
	return <Layout Content={SuggestedUpdateDetails} title="Review Suggested Update" displayTitle contentOwnsBrowserTitle />;
}
