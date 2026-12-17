import {Image, StyleSheet, Text, View} from 'react-native';
import {Link, useLocalSearchParams} from 'expo-router';
import {StatusEnum} from '@northernexplorer/types';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {getBrowserTitleFromSlug, useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';
import {useCart} from '~/store/CartState';

export function ProductDetails() {
	const {id} = useLocalSearchParams<{id: string}>();
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', {});
	const authentication = useAuthentication();
	const isLoggedIn = useIsLoggedIn();
	const {data: cart, loading: cartLoading, refetch: refetchCart} = useCart();
	const {mutate: addToCart, loading: addingToCart} = useApiMutation('store', 'CartController', 'add');
	const product = data?.find(item => item.id === id);
	const cartItems = cart && cart.userId === authentication?.userId ? cart.items : [];
	const hasCurrentCart = Boolean(cart && cart.userId === authentication?.userId);
	const cartQuantity = cartItems.find(item => item.productId === id)?.quantity ?? 0;
	useBrowserTitle(product?.name, getBrowserTitleFromSlug(id, 'Product'));
	const addProduct = async () => {
		if (!product) return;
		const result = await addToCart({productId: product.id});
		if (result) await refetchCart();
	};

	if (loading && !product) return <NESpinner />;

	if (data === null) {
		return (
			<View style={styles.stateContainer}>
				<Text style={styles.message}>Product details couldn't be loaded.</Text>
				<NEButton unstyled primitive="pressable" onPress={() => void refetch()} accessibilityRole="button">
					<Text style={styles.linkText}>Try again</Text>
				</NEButton>
			</View>
		);
	}
	if (!product) {
		return (
			<View style={styles.stateContainer}>
				<Text style={styles.message}>This product could not be found.</Text>
				<Link href="/store" asChild>
					<NEButton unstyled primitive="pressable" accessibilityRole="link">
						<Text style={styles.linkText}>Back to store</Text>
					</NEButton>
				</Link>
			</View>
		);
	}
	const canAddToCart =
		isLoggedIn && hasCurrentCart && !cartLoading && product.status === StatusEnum.InStock && product.inventoryCount > cartQuantity;

	return (
		<View style={styles.container}>
			<View style={styles.productCard}>
				{product.imageUrl ? (
					<Image
						source={{uri: product.imageUrl}}
						style={styles.productImage}
						resizeMode="cover"
						accessibilityLabel={`${product.name} product image`}
					/>
				) : (
					<View style={[styles.productImage, styles.imagePlaceholder]}>
						<Text style={styles.placeholderText}>Image Coming Soon</Text>
					</View>
				)}
				<View style={styles.productDetails}>
					<Text style={styles.productName}>{product.name}</Text>
					<Text style={styles.productDescription}>{product.description}</Text>
					<Text style={styles.productStatus}>Status: {product.status}</Text>
					{product.status === StatusEnum.InStock && <Text style={styles.inventoryCount}>Items in stock: {product.inventoryCount}</Text>}
					{product.status !== StatusEnum.ComingSoon && <Text style={styles.productPrice}>CAD {product.price}</Text>}
				</View>
			</View>
			<View style={styles.actions}>
				{isLoggedIn ? (
					<NEButton
						unstyled
						primitive="pressable"
						onPress={() => void addProduct()}
						disabled={!canAddToCart || addingToCart}
						accessibilityRole="button"
						accessibilityLabel={`Add ${product.name} to cart`}
						style={StyleSheet.flatten([styles.addButton, (!canAddToCart || addingToCart) && styles.disabledButton])}
					>
						<Text style={styles.addButtonText}>Add to cart</Text>
					</NEButton>
				) : (
					<Link href="/user/login" asChild>
						<NEButton unstyled primitive="pressable" style={styles.addButton} accessibilityRole="link">
							<Text style={styles.addButtonText}>Sign in to add</Text>
						</NEButton>
					</Link>
				)}
				<Link href="/store/cart" asChild>
					<NEButton unstyled primitive="pressable" style={styles.cartLink} accessibilityRole="link">
						<Text style={styles.linkText}>View cart ({cartQuantity})</Text>
					</NEButton>
				</Link>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		width: '100%',
		maxWidth: 800,
		alignSelf: 'center',
		paddingHorizontal: 20,
		paddingVertical: 24,
		gap: 16,
	},
	stateContainer: {
		padding: 24,
		alignItems: 'center',
		gap: 12,
	},
	message: {
		color: '#64748b',
		fontSize: 16,
		textAlign: 'center',
	},
	backLink: {
		alignSelf: 'flex-start',
	},
	linkText: {
		color: '#0088cc',
		fontSize: 15,
		fontWeight: '600',
	},
	actions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		flexWrap: 'wrap',
	},
	addButton: {
		backgroundColor: '#0088cc',
		borderRadius: 8,
		paddingHorizontal: 16,
		paddingVertical: 12,
	},
	disabledButton: {
		backgroundColor: '#94a3b8',
	},
	addButtonText: {
		color: '#ffffff',
		fontSize: 15,
		fontWeight: '600',
	},
	cartLink: {
		paddingHorizontal: 12,
		paddingVertical: 12,
	},
	productCard: {
		backgroundColor: '#ffffff',
		borderColor: '#e2e8f0',
		borderRadius: 12,
		borderWidth: 1,
		overflow: 'hidden',
	},
	productImage: {
		width: '100%',
		height: 320,
		backgroundColor: '#f1f5f9',
	},
	imagePlaceholder: {
		alignItems: 'center',
		justifyContent: 'center',
	},
	placeholderText: {
		color: '#64748b',
		fontSize: 14,
	},
	productDetails: {
		padding: 20,
		gap: 12,
	},
	productName: {
		color: '#111827',
		fontSize: 24,
		fontWeight: '700',
	},
	productDescription: {
		color: '#475569',
		fontSize: 16,
		lineHeight: 24,
	},
	productStatus: {
		color: '#475569',
		fontSize: 15,
		fontWeight: '600',
	},
	inventoryCount: {
		color: '#475569',
		fontSize: 15,
	},
	productPrice: {
		color: '#111827',
		fontSize: 20,
		fontWeight: '700',
	},
});
