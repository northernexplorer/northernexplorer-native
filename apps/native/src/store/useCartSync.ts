import {useEffect, useRef} from 'react';
import {CartItemType} from '@northernexplorer/types';
import {useApiMutation} from '~/core/useApiMutation';
import {store} from '~/core/store';
import {useAppDispatch, useAppSelector} from '~/core/storeHooks';
import {useIsOffline} from '~/core/ConnectivityContext';
import {setCartSyncState} from '~/store/cartSlice';

const itemsMatch = (left: CartItemType[] | null | undefined, right: CartItemType[] | null | undefined) =>
	Boolean(
		left &&
		right &&
		left.length === right.length &&
		left.every((item, index) => item.productId === right[index].productId && item.quantity === right[index].quantity),
	);

const hasUnsyncedChanges = (cart: ReturnType<typeof store.getState>['cart']) => {
	if (!cart.serverId) return cart.items.length > 0;
	return !itemsMatch(cart.items, cart.syncedItems);
};

export function useCartSync() {
	const dispatch = useAppDispatch();
	const cart = useAppSelector(state => state.cart);
	const {isOffline} = useIsOffline();
	const {mutate} = useApiMutation('store', 'CartController', 'save');
	const offlineRef = useRef(isOffline);
	offlineRef.current = isOffline;
	const syncingRef = useRef(false);
	const syncRequestedRef = useRef(false);
	const syncRef = useRef<() => void>(() => undefined);

	syncRef.current = () => {
		syncRequestedRef.current = true;
		if (syncingRef.current || offlineRef.current) return;

		syncingRef.current = true;
		void (async () => {
			try {
				while (syncRequestedRef.current && !offlineRef.current) {
					syncRequestedRef.current = false;
					const currentCart = store.getState().cart;
					if (!hasUnsyncedChanges(currentCart)) continue;

					const syncedItems = currentCart.items.map(item => ({...item}));
					const result = await mutate({
						...(currentCart.serverId ? {id: currentCart.serverId} : {}),
						items: syncedItems,
					});
					if (!result) break;

					dispatch(setCartSyncState({serverId: result.id, syncedItems}));
					if (hasUnsyncedChanges(store.getState().cart)) syncRequestedRef.current = true;
				}
			} finally {
				syncingRef.current = false;
				if (syncRequestedRef.current && !offlineRef.current) syncRef.current();
			}
		})();
	};

	useEffect(() => {
		syncRef.current();
	}, [cart.items, cart.serverId, cart.syncedItems, isOffline]);
}
