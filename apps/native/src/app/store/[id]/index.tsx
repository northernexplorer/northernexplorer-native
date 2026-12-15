import {lazy} from 'react';
import {Redirect} from 'expo-router';
import {Layout} from '~/layout/Layout';

const ProductDetails = lazy(() => import('~/store/ProductDetails').then(module => ({default: module.ProductDetails})));

export default function ProductPage() {
	if (!__DEV__) return <Redirect href="/404" />;
	return <Layout Content={ProductDetails} title="Product" displayTitle={false} contentOwnsBrowserTitle />;
}
