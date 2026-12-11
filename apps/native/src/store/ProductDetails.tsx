import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {Link, useLocalSearchParams} from 'expo-router';
import {StatusEnum} from '@northernexplorer/types';
import {Spinner} from '@northernexplorer/tools-web';
import {useApiFetch} from '~/core/useApiFetch';
import {getBrowserTitleFromSlug, useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';
import {useAppDispatch, useAppSelector} from '~/core/storeHooks';
import {addCartItem} from '~/store/cartSlice';

export function ProductDetails() {
	const {id} = useLocalSearchParams<{id: string}>();
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', {});
	const product = data?.find(item => item.id === id);
	const dispatch = useAppDispatch();
	const cartItems = useAppSelector(state => state.cart.items);
	const cartQuantity = cartItems.find(item => item.productId === id)?.quantity ?? 0;
	useBrowserTitle(product?.name, getBrowserTitleFromSlug(id, 'Product'));

	if (loading && !product) return <Spinner />;

	if (data === null) {
		return (
			<View style={styles.stateContainer}>
				<Text style={styles.message}>Product details couldn't be loaded.</Text>
				<Pressable onPress={() => void refetch()} accessibilityRole="button">
					<Text style={styles.linkText}>Try again</Text>
				</Pressable>
			</View>
		);
	}
	if (!product) {
		return (
			<View style={styles.stateContainer}>
				<Text style={styles.message}>This product could not be found.</Text>
				<Link href="/store" asChild>
					<Pressable accessibilityRole="link">
						<Text style={styles.linkText}>Back to store</Text>
					</Pressable>
				</Link>
			</View>
		);
	}
	const canAddToCart = product.status === StatusEnum.InStock && product.inventoryCount > cartQuantity;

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
					{product.status !== StatusEnum.ComingSoon && (
						<Text style={styles.productPrice}>
							{product.currencyCode} {product.price}
						</Text>
					)}
				</View>
			</View>
			<View style={styles.actions}>
				<Pressable
					onPress={() => dispatch(addCartItem({productId: product.id, inventoryCount: product.inventoryCount}))}
					disabled={!canAddToCart}
					accessibilityRole="button"
					accessibilityLabel={`Add ${product.name} to cart`}
					style={StyleSheet.flatten([styles.addButton, !canAddToCart && styles.disabledButton])}
				>
					<Text style={styles.addButtonText}>Add to cart</Text>
				</Pressable>
				<Link href="/store/cart" asChild>
					<Pressable style={styles.cartLink} accessibilityRole="link">
						<Text style={styles.linkText}>View cart ({cartQuantity})</Text>
					</Pressable>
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
