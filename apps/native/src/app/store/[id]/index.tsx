import {lazy} from 'react';
import {Layout} from '~/layout/Layout';
import {FeaturePreviewGuard} from '~/store/FeaturePreviewGuard';

const ProductDetails = lazy(() => import('~/store/ProductDetails').then(module => ({default: module.ProductDetails})));

export default function ProductPage() {
	return (
		<FeaturePreviewGuard>
			<Layout Content={ProductDetails} title="Product" displayTitle={false} contentOwnsBrowserTitle />
		</FeaturePreviewGuard>
	);
}
