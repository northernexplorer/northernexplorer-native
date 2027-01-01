import {Image, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {Link} from 'expo-router';
import {useEffect, useRef, useState} from 'react';
import {StatusEnum} from '@northernexplorer/types';
import {NEButton, NEDropdownField, NESpinner} from '@northernexplorer/ui';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';
import {useCart} from '~/store/CartState';
import {openCheckoutUrl} from '~/store/checkoutNavigation';

const emptyAddress = {fullName: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: 'Canada'};
const provinceTerritoryOptions = [
	'Alberta',
	'British Columbia',
	'Manitoba',
	'New Brunswick',
	'Newfoundland and Labrador',
	'Northwest Territories',
	'Nova Scotia',
	'Nunavut',
	'Ontario',
	'Prince Edward Island',
	'Quebec',
	'Saskatchewan',
	'Yukon',
].map(name => ({label: name, value: name}));
const addressFields: {key: keyof typeof emptyAddress; label: string; required: boolean}[] = [
	{key: 'fullName', label: 'Full name', required: true},
	{key: 'line1', label: 'Address line 1', required: true},
	{key: 'line2', label: 'Address line 2 (optional)', required: false},
	{key: 'city', label: 'City', required: true},
	{key: 'region', label: 'Province / territory', required: true},
	{key: 'postalCode', label: 'Postal code', required: true},
];
const postalCodePattern = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/i;

export function Cart() {
	const [completedOrder, setCompletedOrder] = useState<{id: string; userId: string; paymentUrl: string | null} | null>(null);
	const [shippingAddress, setShippingAddress] = useState(emptyAddress);
	const [discountInput, setDiscountInput] = useState('');
	const checkoutPending = useRef(false);
	const authentication = useAuthentication();
	useEffect(() => {
		setShippingAddress(emptyAddress);
		setDiscountInput('');
	}, [authentication?.userId]);
	const isLoggedIn = useIsLoggedIn();
	const {isOffline} = useIsOffline();
	const {data: cart, loading: cartLoading, error: cartError, refetch: refetchCart} = useCart();
	const isCurrentCart = Boolean(cart && cart.userId === authentication?.userId);
	const cartItems = isCurrentCart && cart ? cart.items : [];
	const pricing = isCurrentCart && cart ? cart.pricing : null;
	const discountCode = isCurrentCart && cart ? cart.discountCode : null;
	const {
		data: products,
		loading: productsLoading,
		refetch: refetchProducts,
	} = useApiFetch('store', 'ProductController', 'getAll', {}, {skip: cartItems.length === 0});
	const {mutate: updateCartItem, loading: updatingCart} = useApiMutation('store', 'CartController', 'update');
	const {mutate: removeCartItem, loading: removingCartItem} = useApiMutation('store', 'CartController', 'remove');
	const {mutate: checkout, loading: checkingOut} = useApiMutation('store', 'CartController', 'checkout');
	const {mutate: applyDiscount, loading: applyingDiscount} = useApiMutation('store', 'CartController', 'applyDiscount');
	const {mutate: removeDiscount, loading: removingDiscount} = useApiMutation('store', 'CartController', 'removeDiscount');
	const busy = updatingCart || removingCartItem || checkingOut || applyingDiscount || removingDiscount;
	const canCheckout =
		!isOffline &&
		!busy &&
		Boolean(pricing) &&
		addressFields.every(field => !field.required || shippingAddress[field.key].trim().length > 0) &&
		postalCodePattern.test(shippingAddress.postalCode.trim()) &&
		products !== null &&
		cartItems.every(item => {
			const product = products.find(currentProduct => currentProduct.id === item.productId);
			return product && product.status === StatusEnum.InStock && product.inventoryCount >= item.quantity;
		});
	const placeOrder = async () => {
		if (!canCheckout || checkoutPending.current || !authentication?.userId) return;
		checkoutPending.current = true;
		try {
			const order = await checkout({shippingAddress});
			if (order) {
				setCompletedOrder({id: order.id, userId: authentication.userId, paymentUrl: order.paymentUrl});
				await refetchCart();
				if (order.paymentUrl) void openCheckoutUrl(order.paymentUrl).catch(() => undefined);
			}
		} finally {
			checkoutPending.current = false;
		}
	};
	const updateQuantity = async (productId: string, quantity: number) => {
		const result = await updateCartItem({productId, quantity});
		if (result) await refetchCart();
	};
	const removeItem = async (productId: string) => {
		const result = await removeCartItem({productId});
		if (result) await refetchCart();
	};
	const submitDiscount = async () => {
		if (isOffline || busy || !discountInput.trim()) return;
		await applyDiscount({code: discountInput.trim()});
		await refetchCart();
	};
	const clearDiscount = async () => {
		if (isOffline || busy) return;
		await removeDiscount({});
		await refetchCart();
	};

	if (!isLoggedIn) {
		return (
			<View style={styles.emptyState}>
				<Text style={styles.emptyTitle}>Sign in to view your cart.</Text>
				<Link href="/user/login" asChild>
					<NEButton unstyled primitive="pressable" style={styles.primaryLink} accessibilityRole="link">
						<Text style={styles.primaryLinkText}>Sign in</Text>
					</NEButton>
				</Link>
			</View>
		);
	}

	if (completedOrder && completedOrder.userId === authentication?.userId) {
		return (
			<View style={styles.emptyState}>
				<Text style={styles.emptyTitle}>Order created</Text>
				<Text style={styles.message}>Order {completedOrder.id}</Text>
				<Text style={styles.message}>
					{completedOrder.paymentUrl
						? 'Complete payment securely with Square. If the checkout page did not open, use the button below.'
						: 'No payment has been collected.'}
				</Text>
				{completedOrder.paymentUrl && (
					<NEButton
						unstyled
						primitive="pressable"
						onPress={() => void openCheckoutUrl(completedOrder.paymentUrl!).catch(() => undefined)}
						accessibilityRole="link"
						style={styles.primaryLink}
					>
						<Text style={styles.primaryLinkText}>Continue to Square checkout</Text>
					</NEButton>
				)}
				<Link href="/store" asChild>
					<NEButton unstyled primitive="pressable" style={styles.primaryLink} accessibilityRole="link">
						<Text style={styles.primaryLinkText}>Browse store</Text>
					</NEButton>
				</Link>
			</View>
		);
	}

	if (cartLoading || (!isCurrentCart && !cartError && !isOffline)) return <NESpinner />;

	if (!isCurrentCart) {
		return (
			<View style={styles.emptyState}>
				<Text style={styles.message}>{isOffline ? 'Connect to the internet to view your cart.' : "Your cart couldn't be loaded."}</Text>
				{!isOffline && (
					<NEButton unstyled primitive="pressable" onPress={() => void refetchCart()} accessibilityRole="button">
						<Text style={styles.linkText}>Try again</Text>
					</NEButton>
				)}
			</View>
		);
	}

	if (cartItems.length === 0) {
		return (
			<View style={styles.emptyState}>
				<Text style={styles.emptyTitle}>Your cart is empty.</Text>
				<Text style={styles.message}>Browse the store to find something to add.</Text>
				<Link href="/store" asChild>
					<NEButton unstyled primitive="pressable" style={styles.primaryLink} accessibilityRole="link">
						<Text style={styles.primaryLinkText}>Browse store</Text>
					</NEButton>
				</Link>
			</View>
		);
	}

	const formatPrice = (amount: number) => `CAD ${amount.toFixed(2)}`;

	return (
		<ScrollView contentContainerStyle={styles.container}>
			{products === null && (
				<View style={styles.catalogNotice}>
					<Text style={styles.message}>
						{productsLoading ? 'Checking current product availability…' : 'Product availability could not be checked.'}
					</Text>
					{!productsLoading && (
						<NEButton unstyled primitive="pressable" onPress={() => void refetchProducts()} accessibilityRole="button">
							<Text style={styles.linkText}>Try again</Text>
						</NEButton>
					)}
				</View>
			)}
			{cartItems.map(item => {
				const product = products?.find(currentProduct => currentProduct.id === item.productId);
				const canIncrease = Boolean(product && product.status === StatusEnum.InStock && item.quantity < product.inventoryCount);
				let availabilityMessage: string;

				if (!product) {
					availabilityMessage = products === null ? 'Availability is being checked.' : 'This product is no longer available.';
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
							<Text style={styles.productPrice}>{product ? `CAD ${product.price} each` : 'Price unavailable'}</Text>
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
									<NEButton
										unstyled
										primitive="pressable"
										onPress={() => void updateQuantity(item.productId, item.quantity - 1)}
										disabled={item.quantity <= 1 || busy}
										accessibilityRole="button"
										accessibilityLabel={`Decrease quantity of ${product?.name ?? 'product'}`}
										style={StyleSheet.flatten([styles.quantityButton, (item.quantity <= 1 || busy) && styles.disabledControl])}
									>
										<Text style={styles.quantityButtonText}>−</Text>
									</NEButton>
									<Text style={styles.quantityText}>Quantity: {item.quantity}</Text>
									<NEButton
										unstyled
										primitive="pressable"
										onPress={() => void updateQuantity(item.productId, item.quantity + 1)}
										disabled={!canIncrease || busy}
										accessibilityRole="button"
										accessibilityLabel={`Increase quantity of ${product?.name ?? 'product'}`}
										style={StyleSheet.flatten([styles.quantityButton, (!canIncrease || busy) && styles.disabledControl])}
									>
										<Text style={styles.quantityButtonText}>+</Text>
									</NEButton>
								</View>
								<NEButton
									unstyled
									primitive="pressable"
									onPress={() => void removeItem(item.productId)}
									disabled={busy}
									accessibilityRole="button"
									accessibilityLabel={`Remove ${product?.name ?? 'product'} from cart`}
								>
									<Text style={styles.removeText}>Remove</Text>
								</NEButton>
							</View>
						</View>
					</View>
				);
			})}
			<View style={styles.checkoutSection}>
				<Text style={styles.checkoutTitle}>Discount code</Text>
				{discountCode ? (
					<>
						<Text>Applied: {discountCode}</Text>
						<NEButton
							unstyled
							primitive="pressable"
							onPress={() => void clearDiscount()}
							disabled={isOffline || busy}
							accessibilityRole="button"
							style={(isOffline || busy) && styles.disabledControl}
						>
							<Text style={styles.removeText}>{removingDiscount ? 'Removing…' : 'Remove discount'}</Text>
						</NEButton>
					</>
				) : (
					<>
						<TextInput
							style={styles.addressInput}
							accessibilityLabel="Discount code"
							value={discountInput}
							onChangeText={value => setDiscountInput(value.toUpperCase())}
							editable={!isOffline && !busy}
							autoCapitalize="characters"
						/>
						<NEButton
							unstyled
							primitive="pressable"
							onPress={() => void submitDiscount()}
							disabled={isOffline || busy || !discountInput.trim()}
							accessibilityRole="button"
							style={StyleSheet.flatten([styles.primaryLink, (isOffline || busy || !discountInput.trim()) && styles.disabledControl])}
						>
							<Text style={styles.primaryLinkText}>{applyingDiscount ? 'Applying…' : 'Apply discount'}</Text>
						</NEButton>
					</>
				)}
			</View>
			<View style={styles.checkoutSection}>
				<Text>Subtotal: {pricing ? formatPrice(pricing.subtotal) : 'Price unavailable'}</Text>
				{Boolean(discountCode) && pricing && <Text>Discount: −{formatPrice(pricing.discount)}</Text>}
				<Text>Shipping: {pricing ? formatPrice(pricing.shipping) : 'Price unavailable'}</Text>
				<Text>GST: {pricing ? formatPrice(pricing.gst) : 'Price unavailable'}</Text>
				<Text style={styles.checkoutTitle}>Total: {pricing ? formatPrice(pricing.total) : 'Price unavailable'}</Text>
				{!pricing && (
					<View style={styles.catalogNotice}>
						<Text style={styles.message}>
							{isOffline
								? 'Reconnect to the internet to calculate pricing and check out.'
								: 'Pricing is unavailable right now. Try again; if it remains unavailable, contact support.'}
						</Text>
						{!isOffline && (
							<NEButton unstyled primitive="pressable" onPress={() => void refetchCart()} disabled={busy} accessibilityRole="button">
								<Text style={styles.linkText}>Retry pricing</Text>
							</NEButton>
						)}
					</View>
				)}
			</View>
			<View style={styles.checkoutSection}>
				<Text style={styles.checkoutTitle}>Shipping address</Text>
				{addressFields.map(field =>
					field.key === 'region' ? (
						<NEDropdownField<'region', string>
							key={field.key}
							fieldName="region"
							label={field.label}
							value={shippingAddress.region}
							options={provinceTerritoryOptions}
							updateField={(_, value) => setShippingAddress(current => ({...current, region: value}))}
							disabled={busy}
						/>
					) : (
						<View key={field.key} style={styles.addressField}>
							<Text style={styles.addressLabel}>{field.label}</Text>
							<TextInput
								style={styles.addressInput}
								accessibilityLabel={field.label}
								value={shippingAddress[field.key]}
								onChangeText={value => setShippingAddress(current => ({...current, [field.key]: value}))}
								editable={!busy}
							/>
						</View>
					),
				)}
				{shippingAddress.postalCode.length > 0 && !postalCodePattern.test(shippingAddress.postalCode.trim()) && (
					<Text>Enter a valid Canadian postal code.</Text>
				)}
				{addressFields.some(field => field.required && !shippingAddress[field.key].trim()) && (
					<Text style={styles.message}>Complete the required shipping address fields to continue.</Text>
				)}
				<Text style={styles.addressLabel}>Country: Canada</Text>
			</View>
			<View style={styles.checkoutSection}>
				<Text style={styles.checkoutTitle}>Payment</Text>
				<Text style={styles.message}>Pay securely by credit or debit card through Square.</Text>
			</View>
			{isOffline && <Text style={styles.message}>Reconnect to the internet before checking out.</Text>}
			<NEButton
				unstyled
				primitive="pressable"
				onPress={() => void placeOrder()}
				disabled={!canCheckout}
				accessibilityRole="button"
				style={StyleSheet.flatten([styles.primaryLink, !canCheckout && styles.disabledControl])}
			>
				<Text style={styles.primaryLinkText}>{checkingOut ? 'Creating order…' : 'Checkout'}</Text>
			</NEButton>
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	checkoutSection: {gap: 12, padding: 16, borderWidth: 1, borderColor: '#dee2e6', borderRadius: 8},
	checkoutTitle: {fontSize: 18, fontWeight: '600'},
	addressField: {gap: 6},
	addressLabel: {fontSize: 15, fontWeight: '600', color: '#333'},
	addressInput: {
		borderWidth: 1,
		borderColor: '#ccc',
		borderRadius: 8,
		backgroundColor: '#fff',
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 16,
		color: '#000',
	},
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
