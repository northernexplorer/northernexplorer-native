import {PropsWithChildren} from 'react';
import {CartContext} from './CartState';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';

function useCartFetch() {
	const isLoggedIn = useIsLoggedIn();
	return useApiFetch('store', 'CartController', 'get', {}, {skip: !__DEV__ || !isLoggedIn});
}

export type CartState = ReturnType<typeof useCartFetch>;

export function CartProvider({children}: PropsWithChildren) {
	const cart = useCartFetch();
	return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}
