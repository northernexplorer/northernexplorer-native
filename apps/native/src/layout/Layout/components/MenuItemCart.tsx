import {NEButton} from '@northernexplorer/ui';
import {StyleSheet, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Link, usePathname} from 'expo-router';
import {styles} from '~/layout/Layout/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';
import {useCart} from '~/store/CartState';

export function MenuItemCart() {
	const isActive = usePathname() === '/store/cart';
	const authentication = useAuthentication();
	const isLoggedIn = useIsLoggedIn();
	const {data: cart} = useCart();
	const hasItems = isLoggedIn && !!cart && cart.userId === authentication?.userId && cart.items.length > 0;

	return (
		<Link href="/store/cart" asChild>
			<NEButton
				unstyled
				primitive="pressable"
				accessibilityLabel={hasItems ? 'Cart, contains items' : 'Cart'}
				accessibilityRole="link"
				style={StyleSheet.flatten([styles.menuItem, isActive && styles.activeItem])}
			>
				<View style={styles.notificationIconContainer}>
					<Ionicons name="cart-outline" size={18} color={isActive ? 'white' : '#d9d9d9'} />
					{hasItems && <View style={styles.notificationBadge} />}
				</View>
			</NEButton>
		</Link>
	);
}
