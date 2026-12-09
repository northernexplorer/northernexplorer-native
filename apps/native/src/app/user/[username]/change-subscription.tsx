import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ChangeSubscription = lazy(() => import('~/user/ChangeSubscription').then(module => ({default: module.ChangeSubscription})));

export default function () {
	return <Layout Content={ChangeSubscription} title="Change Subscription" displayTitle />;
}
