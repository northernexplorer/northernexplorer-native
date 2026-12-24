import {PropsWithChildren} from 'react';
import {CartContext} from './CartState';
import {useFeaturePreview} from './FeaturePreviewGuard';
import {useApiFetchOnMount} from '~/core/useApiFetch';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';

function useCartFetch() {
	const isLoggedIn = useIsLoggedIn();
	const hasFeaturePreview = useFeaturePreview();
	return useApiFetchOnMount('store', 'CartController', 'get', {}, {skip: !hasFeaturePreview || !isLoggedIn});
}

export type CartState = ReturnType<typeof useCartFetch>;

export function CartProvider({children}: PropsWithChildren) {
	const cart = useCartFetch();
	return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}
