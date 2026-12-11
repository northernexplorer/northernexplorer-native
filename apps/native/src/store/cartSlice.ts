import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {CartItemType, CartType} from '@northernexplorer/types';

export type CartState = CartType & {
	serverId: string | null;
	syncedItems: CartItemType[] | null;
};

const initialState: CartState = {
	serverId: null,
	syncedItems: null,
	items: [],
};

const cartSlice = createSlice({
	name: 'cart',
	initialState,
	reducers: {
		addCartItem(state, action: PayloadAction<{productId: string; inventoryCount: number}>) {
			const {productId, inventoryCount} = action.payload;
			if (!Number.isInteger(inventoryCount) || inventoryCount < 1) return;

			const existingItem = state.items.find(item => item.productId === productId);
			if (existingItem) {
				if (existingItem.quantity < inventoryCount) existingItem.quantity += 1;
				return;
			}

			state.items.push({productId, quantity: 1});
		},
		setCartItemQuantity(state, action: PayloadAction<{productId: string; quantity: number; inventoryCount: number}>) {
			const {productId, quantity, inventoryCount} = action.payload;
			const item = state.items.find(cartItem => cartItem.productId === productId);
			if (!item || !Number.isInteger(quantity) || quantity < 1) return;
			if (quantity > item.quantity && quantity > inventoryCount) return;

			item.quantity = quantity;
		},
		removeCartItem(state, action: PayloadAction<string>) {
			state.items = state.items.filter(item => item.productId !== action.payload);
		},
		setCartSyncState(state, action: PayloadAction<{serverId: string; syncedItems: CartItemType[]}>) {
			state.serverId = action.payload.serverId;
			state.syncedItems = action.payload.syncedItems;
		},
	},
});

export const {addCartItem, setCartItemQuantity, removeCartItem, setCartSyncState} = cartSlice.actions;

export default cartSlice.reducer;
