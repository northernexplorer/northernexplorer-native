import {PropsWithChildren} from 'react';
import {NotificationProvider} from '~/system/NotificationContext';
import {CartProvider} from '~/store/CartContext';

export function LayoutProviders({children}: PropsWithChildren) {
	return (
		<CartProvider>
			<NotificationProvider>{children}</NotificationProvider>
		</CartProvider>
	);
}
