import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ProductDetails = lazy(() => import('~/store/ProductDetails').then(module => ({default: module.ProductDetails})));

export default function ProductPage() {
	return <Layout Content={ProductDetails} title="Product" displayTitle={false} contentOwnsBrowserTitle />;
}
