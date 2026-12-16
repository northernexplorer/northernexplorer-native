import {lazy} from 'react';
import {Redirect} from 'expo-router';
import {Layout} from '~/layout/Layout';

const Store = lazy(() => import('~/store/Store').then(module => ({default: module.Store})));

export default function StorePage() {
	if (!__DEV__) return <Redirect href="/404" />;
	return <Layout Content={Store} title="Store" displayTitle />;
}
