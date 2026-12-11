import {Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link} from 'expo-router';
import {StatusEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useAppDispatch, useAppSelector} from '~/core/storeHooks';
import {removeCartItem, setCartItemQuantity} from '~/store/cartSlice';

export function Cart() {
	const dispatch = useAppDispatch();
	const cartItems = useAppSelector(state => state.cart.items);
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', {}, {skip: cartItems.length === 0});

	if (cartItems.length === 0) {
		return (
			<View style={styles.emptyState}>
				<Text style={styles.emptyTitle}>Your cart is empty.</Text>
				<Text style={styles.message}>Browse the store to find something to add.</Text>
				<Link href="/store" asChild>
					<Pressable style={styles.primaryLink} accessibilityRole="link">
						<Text style={styles.primaryLinkText}>Browse store</Text>
					</Pressable>
				</Link>
			</View>
		);
	}

	return (
		<ScrollView contentContainerStyle={styles.container}>
			{data === null && (
				<View style={styles.catalogNotice}>
					<Text style={styles.message}>
						{loading ? 'Checking current product availability…' : 'Product availability could not be checked.'}
					</Text>
					{!loading && (
						<Pressable onPress={() => void refetch()} accessibilityRole="button">
							<Text style={styles.linkText}>Try again</Text>
						</Pressable>
					)}
				</View>
			)}
			{cartItems.map(item => {
				const product = data?.find(currentProduct => currentProduct.id === item.productId);
				const canIncrease = Boolean(product && product.status === StatusEnum.InStock && item.quantity < product.inventoryCount);
				let availabilityMessage: string;

				if (!product) {
					availabilityMessage = data === null ? 'Availability is being checked.' : 'This product is no longer available.';
				} else if (product.status !== StatusEnum.InStock || product.inventoryCount < 1) {
					availabilityMessage = `Unavailable — ${product.status}.`;
				} else if (item.quantity > product.inventoryCount) {
					availabilityMessage = `Only ${product.inventoryCount} in stock. Reduce the quantity or remove this item.`;
				} else {
					availabilityMessage = `${product.inventoryCount} in stock.`;
				}

				return (
					<View key={item.productId} style={styles.itemCard}>
						{product?.imageUrl ? (
							<Image
								source={{uri: product.imageUrl}}
								style={styles.productImage}
								resizeMode="cover"
								accessibilityLabel={`${product.name} product image`}
							/>
						) : (
							<View style={[styles.productImage, styles.imagePlaceholder]}>
								<Text style={styles.placeholderText}>No image</Text>
							</View>
						)}
						<View style={styles.itemDetails}>
							<Text style={styles.productName}>{product?.name ?? `Product ${item.productId}`}</Text>
							<Text style={styles.productPrice}>{product ? `${product.currencyCode} ${product.price} each` : 'Price unavailable'}</Text>
							<Text
								style={[
									styles.availability,
									(!product ||
										product.status !== StatusEnum.InStock ||
										product.inventoryCount < 1 ||
										item.quantity > product.inventoryCount) &&
										styles.unavailable,
								]}
							>
								{availabilityMessage}
							</Text>
							<View style={styles.itemActions}>
								<View style={styles.quantityControls}>
									<Pressable
										onPress={() =>
											dispatch(
												setCartItemQuantity({
													productId: item.productId,
													quantity: item.quantity - 1,
													inventoryCount: product?.inventoryCount ?? 0,
												}),
											)
										}
										disabled={item.quantity <= 1}
										accessibilityRole="button"
										accessibilityLabel={`Decrease quantity of ${product?.name ?? 'product'}`}
										style={StyleSheet.flatten([styles.quantityButton, item.quantity <= 1 && styles.disabledControl])}
									>
										<Text style={styles.quantityButtonText}>−</Text>
									</Pressable>
									<Text style={styles.quantityText}>Quantity: {item.quantity}</Text>
									<Pressable
										onPress={() =>
											dispatch(
												setCartItemQuantity({
													productId: item.productId,
													quantity: item.quantity + 1,
													inventoryCount: product?.inventoryCount ?? 0,
												}),
											)
										}
										disabled={!canIncrease}
										accessibilityRole="button"
										accessibilityLabel={`Increase quantity of ${product?.name ?? 'product'}`}
										style={StyleSheet.flatten([styles.quantityButton, !canIncrease && styles.disabledControl])}
									>
										<Text style={styles.quantityButtonText}>+</Text>
									</Pressable>
								</View>
								<Pressable
									onPress={() => dispatch(removeCartItem(item.productId))}
									accessibilityRole="button"
									accessibilityLabel={`Remove ${product?.name ?? 'product'} from cart`}
								>
									<Text style={styles.removeText}>Remove</Text>
								</Pressable>
							</View>
						</View>
					</View>
				);
			})}
		</ScrollView>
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
	emptyState: {
		padding: 24,
		alignItems: 'center',
		gap: 12,
	},
	emptyTitle: {
		color: '#111827',
		fontSize: 20,
		fontWeight: '700',
		textAlign: 'center',
	},
	message: {
		color: '#64748b',
		fontSize: 15,
		textAlign: 'center',
	},
	catalogNotice: {
		alignItems: 'center',
		gap: 8,
		padding: 12,
		backgroundColor: '#f1f5f9',
		borderRadius: 8,
	},
	primaryLink: {
		backgroundColor: '#0088cc',
		borderRadius: 8,
		paddingHorizontal: 16,
		paddingVertical: 12,
	},
	primaryLinkText: {
		color: '#ffffff',
		fontSize: 15,
		fontWeight: '600',
	},
	linkText: {
		color: '#0088cc',
		fontSize: 15,
		fontWeight: '600',
	},
	itemCard: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 16,
		padding: 16,
		backgroundColor: '#ffffff',
		borderColor: '#e2e8f0',
		borderWidth: 1,
		borderRadius: 12,
	},
	productImage: {
		width: 88,
		height: 88,
		backgroundColor: '#f1f5f9',
		borderRadius: 8,
	},
	imagePlaceholder: {
		alignItems: 'center',
		justifyContent: 'center',
	},
	placeholderText: {
		color: '#64748b',
		fontSize: 12,
	},
	itemDetails: {
		flex: 1,
		gap: 8,
	},
	productName: {
		color: '#111827',
		fontSize: 17,
		fontWeight: '700',
	},
	productPrice: {
		color: '#111827',
		fontSize: 15,
		fontWeight: '600',
	},
	availability: {
		color: '#475569',
		fontSize: 14,
	},
	unavailable: {
		color: '#b45309',
	},
	itemActions: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		flexWrap: 'wrap',
		gap: 12,
	},
	quantityControls: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
	},
	quantityButton: {
		width: 36,
		height: 36,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#e0f2fe',
		borderRadius: 8,
	},
	disabledControl: {
		backgroundColor: '#e2e8f0',
	},
	quantityButtonText: {
		color: '#0369a1',
		fontSize: 20,
		fontWeight: '700',
	},
	quantityText: {
		color: '#334155',
		fontSize: 14,
	},
	removeText: {
		color: '#b91c1c',
		fontSize: 14,
		fontWeight: '600',
		paddingVertical: 8,
	},
});
