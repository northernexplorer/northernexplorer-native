import {ComponentProps, useState} from 'react';
import {Modal, Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Link, usePathname} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {RolesEnum} from '@northernexplorer/types';
import {MenuBranding} from './MenuBranding';
import {styles} from '~/layout/Layout/styles';
import {MenuItemDefault} from '~/layout/Layout/components/MenuItemDefault';
import {MenuItemNotification} from '~/layout/Layout/components/MenuItemNotification';
import {MenuItemUser} from '~/layout/Layout/components/MenuItemUser';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';
import {useCart} from '~/store/CartState';

type Icon = ComponentProps<typeof MenuItemDefault>['icon'];

type MenuItem = {
	label: string;
	route: string;
	icon: Icon;
	role?: RolesEnum;
};

const MENU_ITEMS: MenuItem[] = [
	{label: 'Dashboard', route: '/', icon: 'grid-outline'},
	{label: 'Search', route: '/search', icon: 'search-outline'},
	{label: 'Map', route: '/map', icon: 'map'},
	{label: 'Store', route: '/store', icon: 'storefront-outline', role: RolesEnum.FeaturePreview},
	{label: 'Admin', route: '/admin', icon: 'shield-checkmark', role: RolesEnum.Admin},
];

function MenuItemCart() {
	const isActive = usePathname() === '/store/cart';
	const authentication = useAuthentication();
	const isLoggedIn = useIsLoggedIn();
	const {data: cart} = useCart();
	const hasItems = isLoggedIn && !!cart && cart.userId === authentication?.userId && cart.items.length > 0;

	return (
		<Link href="/store/cart" asChild>
			<Pressable
				accessibilityLabel={hasItems ? 'Cart, contains items' : 'Cart'}
				accessibilityRole="link"
				style={StyleSheet.flatten([styles.menuItem, isActive && styles.activeItem])}
			>
				<View style={styles.notificationIconContainer}>
					<Ionicons name="cart-outline" size={18} color={isActive ? 'white' : '#d9d9d9'} />
					{hasItems && <View style={styles.notificationBadge} />}
				</View>
			</Pressable>
		</Link>
	);
}

export function Navigation() {
	const authentication = useAuthentication();
	const isLoggedIn = useIsLoggedIn();
	const hasFeaturePreview = authentication?.roles?.includes(RolesEnum.FeaturePreview) ?? false;
	const {width} = useWindowDimensions();
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	const isMobile = width < 768;

	const renderLinks = (isMobileDrawer = false) => (
		<View style={isMobileDrawer ? styles.drawerLinks : styles.desktopLinks}>
			{MENU_ITEMS.map(item => {
				if (!item.role || authentication?.roles?.includes(item.role)) {
					return (
						<MenuItemDefault
							key={item.route}
							route={item.route}
							icon={item.icon}
							isMobileDrawer={isMobileDrawer}
							label={item.label}
							setIsMenuOpen={setIsMenuOpen}
						/>
					);
				}
				return null;
			})}
		</View>
	);

	return (
		<View nativeID="site-navigation" style={[styles.navbarContainer, __DEV__ && styles.developmentNavbarBorder]}>
			<View style={[styles.navbar, __DEV__ && styles.developmentNavbarBorder, isMobile ? styles.mobileNavbar : styles.desktopNavbar]}>
				{isMobile ? (
					<>
						{/* --- MOBILE NAVBAR --- */}
						<Pressable onPress={() => setIsMenuOpen(true)} style={styles.hamburger}>
							<Ionicons name="menu-outline" size={28} color="white" />
						</Pressable>
						<MenuBranding setIsMenuOpen={setIsMenuOpen} isDrawer={false} />
						<View style={styles.mobileNavActions}>
							{isLoggedIn && <MenuItemNotification />}
							{hasFeaturePreview && <MenuItemCart />}
							<MenuItemUser />
						</View>
					</>
				) : (
					<>
						{/* --- DESKTOP NAVBAR --- */}
						<MenuBranding setIsMenuOpen={setIsMenuOpen} isDrawer={false} />
						<View style={styles.desktopNavGroup}>
							{renderLinks(false)}
							<View style={styles.desktopLinks}>
								{isLoggedIn && <MenuItemNotification />}
								{hasFeaturePreview && <MenuItemCart />}
								<MenuItemUser />
							</View>
						</View>
					</>
				)}

				{/* --- MOBILE MODAL SLIDE-OUT DRAWER --- */}
				{isMobile && (
					<Modal visible={isMenuOpen} transparent={true} animationType="fade" onRequestClose={() => setIsMenuOpen(false)}>
						<Pressable style={styles.backdrop} onPress={() => setIsMenuOpen(false)}>
							<Pressable style={styles.drawerContainer} onPress={e => e.stopPropagation()}>
								<SafeAreaView edges={['top', 'bottom', 'left', 'right']}>
									{/* Drawer Header */}
									<View style={styles.drawerHeader}>
										<MenuBranding setIsMenuOpen={setIsMenuOpen} isDrawer={true} />
										<Pressable onPress={() => setIsMenuOpen(false)}>
											<Ionicons name="close-outline" size={28} color="white" />
										</Pressable>
									</View>

									{/* Menu Links List */}
									{renderLinks(true)}
								</SafeAreaView>
							</Pressable>
						</Pressable>
					</Modal>
				)}
			</View>
		</View>
	);
}
