import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const SuggestedUpdates = lazy(() => import('~/location/SuggestedUpdates').then(module => ({default: module.SuggestedUpdates})));

export default function () {
	return <Layout Content={SuggestedUpdates} title="Suggested Updates" displayTitle />;
}
