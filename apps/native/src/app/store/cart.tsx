import {lazy} from 'react';
import {Layout} from '~/layout/Layout';
import {FeaturePreviewGuard} from '~/store/FeaturePreviewGuard';

const Cart = lazy(() => import('~/store/Cart').then(module => ({default: module.Cart})));

export default function CartPage() {
	return (
		<FeaturePreviewGuard>
			<Layout Content={Cart} title="Cart" displayTitle />
		</FeaturePreviewGuard>
	);
}
