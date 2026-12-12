import {Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link} from 'expo-router';
import {StatusEnum} from '@northernexplorer/types';
import {Spinner} from '@northernexplorer/tools-web';
import {useState} from 'react';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';

export function Store() {
	const [listWidth, setListWidth] = useState(0);
	const authentication = useAuthentication();
	const isLoggedIn = useIsLoggedIn();
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', {});
	const {data: cart, loading: cartLoading, refetch: refetchCart} = useApiFetch('store', 'CartController', 'get', {}, {skip: !isLoggedIn});
	const {mutate: addToCart, loading: addingToCart} = useApiMutation('store', 'CartController', 'add');
	const cartItems = cart && cart.userId === authentication?.userId ? cart.items : [];
	const hasCurrentCart = Boolean(cart && cart.userId === authentication?.userId);
	const columnCount = Math.max(1, Math.min(3, Math.floor((listWidth + 16) / 236)));
	const cardWidth = listWidth > 0 ? (listWidth - 16 * (columnCount - 1)) / columnCount : '100%';
	const cartItemCount = cartItems.reduce((count, item) => count + item.quantity, 0);
	const addProduct = async (productId: string) => {
		const result = await addToCart({productId});
		if (result) await refetchCart();
	};

	if (loading) return <Spinner />;

	if (data === null) {
		return (
			<View style={styles.stateContainer}>
				<Text style={styles.emptyMessage}>Products couldn't be loaded.</Text>
				<Pressable onPress={() => void refetch()} accessibilityRole="button">
					<Text style={styles.retryText}>Try again</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<ScrollView contentContainerStyle={styles.container}>
			<View style={styles.storeHeader}>
				<Text style={styles.headerText}>Choose from our available products.</Text>
				<Link href="/store/cart" asChild>
					<Pressable style={styles.cartLink} accessibilityRole="link">
						<Text style={styles.cartLinkText}>View cart ({cartItemCount})</Text>
					</Pressable>
				</Link>
			</View>
			{data.length === 0 ? (
				<Text style={styles.emptyMessage}>There are no products available right now.</Text>
			) : (
				<View
					style={styles.productList}
					onLayout={({nativeEvent: {layout}}) => {
						setListWidth(currentWidth => (currentWidth === layout.width ? currentWidth : layout.width));
					}}
				>
					{data.map(product => {
						const cartQuantity = cartItems.find(item => item.productId === product.id)?.quantity ?? 0;
						const canAddToCart =
							isLoggedIn && hasCurrentCart && !cartLoading && product.status === StatusEnum.InStock && product.inventoryCount > cartQuantity;

						return (
							<View key={product.id} style={[styles.productCard, {width: cardWidth}]}>
								<Link href={`/store/${product.id}`} asChild>
									<Pressable
										style={styles.productLink}
										accessibilityRole="link"
										accessibilityLabel={`${product.name}, view product details`}
									>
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
											{product.status === StatusEnum.InStock && (
												<Text style={styles.inventoryCount}>Items in stock: {product.inventoryCount}</Text>
											)}
											{product.status !== StatusEnum.ComingSoon && (
												<Text style={styles.productPrice}>
													{product.currencyCode} {product.price}
												</Text>
											)}
										</View>
									</Pressable>
								</Link>
								<View style={styles.cardActions}>
									{cartQuantity > 0 && <Text style={styles.inCartText}>In cart: {cartQuantity}</Text>}
									{isLoggedIn ? (
										<Pressable
											onPress={() => void addProduct(product.id)}
											disabled={!canAddToCart || addingToCart}
											accessibilityRole="button"
											accessibilityLabel={`Add ${product.name} to cart`}
											style={StyleSheet.flatten([styles.addButton, (!canAddToCart || addingToCart) && styles.disabledButton])}
										>
											<Text style={styles.addButtonText}>Add to cart</Text>
										</Pressable>
									) : (
										<Link href="/user/login" asChild>
											<Pressable style={styles.addButton} accessibilityRole="link">
												<Text style={styles.addButtonText}>Sign in to add</Text>
											</Pressable>
										</Link>
									)}
								</View>
							</View>
						);
					})}
				</View>
			)}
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
	storeHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
	},
	headerText: {
		color: '#475569',
		fontSize: 16,
		flex: 1,
	},
	cartLink: {
		backgroundColor: '#0088cc',
		borderRadius: 8,
		paddingHorizontal: 12,
		paddingVertical: 10,
	},
	cartLinkText: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '600',
	},
	stateContainer: {
		padding: 24,
		alignItems: 'center',
		gap: 12,
	},
	emptyMessage: {
		color: '#64748b',
		fontSize: 16,
		textAlign: 'center',
	},
	retryText: {
		color: '#0088cc',
		fontSize: 15,
		fontWeight: '600',
	},
	productList: {
		width: '100%',
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 16,
	},
	productCard: {
		backgroundColor: '#ffffff',
		borderColor: '#e2e8f0',
		borderRadius: 12,
		borderWidth: 1,
		overflow: 'hidden',
	},
	productLink: {
		width: '100%',
	},
	productImage: {
		width: '100%',
		height: 220,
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
		padding: 16,
		gap: 8,
	},
	productName: {
		color: '#111827',
		fontSize: 18,
		fontWeight: '700',
	},
	productDescription: {
		color: '#475569',
		fontSize: 14,
		lineHeight: 20,
	},
	productStatus: {
		color: '#475569',
		fontSize: 14,
		fontWeight: '600',
	},
	inventoryCount: {
		color: '#475569',
		fontSize: 14,
	},
	productPrice: {
		color: '#111827',
		fontSize: 16,
		fontWeight: '700',
	},
	cardActions: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingBottom: 16,
		gap: 8,
	},
	inCartText: {
		color: '#475569',
		fontSize: 13,
	},
	addButton: {
		backgroundColor: '#0088cc',
		borderRadius: 8,
		paddingHorizontal: 12,
		paddingVertical: 10,
	},
	disabledButton: {
		backgroundColor: '#94a3b8',
	},
	addButtonText: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '600',
	},
});
