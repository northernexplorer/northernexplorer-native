import {PropsWithChildren, createContext, useContext} from 'react';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';

function useCartFetch() {
	const isLoggedIn = useIsLoggedIn();
	return useApiFetch('store', 'CartController', 'get', {}, {skip: !isLoggedIn});
}

const CartContext = createContext<ReturnType<typeof useCartFetch> | null>(null);

export function CartProvider({children}: PropsWithChildren) {
	const cart = useCartFetch();
	return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}

export function useCart() {
	const cart = useContext(CartContext);
	if (!cart) throw new Error('useCart must be used within CartProvider');
	return cart;
}
