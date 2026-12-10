import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Store = lazy(() => import('~/system/Store').then(module => ({default: module.Store})));

export default function StorePage() {
	return <Layout Content={Store} title="Store" displayTitle />;
}
