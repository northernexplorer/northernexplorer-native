import {lazy} from 'react';
import {Layout} from '~/layout/Layout';
import {FeaturePreviewGuard} from '~/store/FeaturePreviewGuard';

const Store = lazy(() => import('~/store/Store').then(module => ({default: module.Store})));

export default function StorePage() {
	return (
		<FeaturePreviewGuard>
			<Layout Content={Store} title="Store" displayTitle />
		</FeaturePreviewGuard>
	);
}
