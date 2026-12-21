import {Linking, StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams} from 'expo-router';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function OrderDetails() {
	const {username, id} = useLocalSearchParams<{username: string; id: string}>();
	const authentication = useAuthentication();
	const isOwner = authentication?.username === username;
	const {isOffline} = useIsOffline();
	const {data: orders, loading, refetch} = useApiFetch('store', 'OrderController', 'getMine', isOwner ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isOwner) return <Redirect href="404" />;
	if (loading && !orders && !isOffline) return <NESpinner />;

	const order = orders?.find(item => item.id === id);
	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.secondary}>Offline. Orders may be out of date.</Text>}
			{!orders ? (
				<NEButton unstyled primitive="pressable" onPress={refetch} accessibilityRole="button" disabled={isOffline}>
					<Text style={styles.link}>Retry</Text>
				</NEButton>
			) : !order ? (
				<Text>Order not found.</Text>
			) : (
				<View style={styles.invoice}>
					<View style={styles.header}>
						<View style={styles.headerCopy}>
							<Text style={styles.invoiceTitle}>Order summary</Text>
							<Text style={styles.secondary}>Order ID: {order.id}</Text>
							<Text style={styles.secondary}>Placed: {new Date(order.createdAt).toLocaleString()}</Text>
						</View>
						<Text style={styles.status}>{order.status}</Text>
					</View>
					<View style={styles.details}>
						<View style={styles.detailBlock}>
							<Text style={styles.sectionTitle}>Ship to</Text>
							{order.shippingAddress ? (
								<>
									<Text style={styles.text}>{order.shippingAddress.fullName}</Text>
									<Text style={styles.text}>{order.shippingAddress.line1}</Text>
									{Boolean(order.shippingAddress.line2) && <Text style={styles.text}>{order.shippingAddress.line2}</Text>}
									<Text style={styles.text}>
										{order.shippingAddress.city}, {order.shippingAddress.region} {order.shippingAddress.postalCode}
									</Text>
									<Text style={styles.text}>{order.shippingAddress.country}</Text>
								</>
							) : (
								<Text style={styles.text}>Not provided</Text>
							)}
						</View>
						<View style={styles.detailBlock}>
							<Text style={styles.sectionTitle}>Payment option</Text>
							<Text style={styles.text}>
								{order.paymentMethod === 'E_TRANSFER' ? 'E-transfer' : order.paymentMethod === 'SQUARE' ? 'Square' : 'Not provided'}
							</Text>
							{order.status === 'Pending' && order.paymentMethod === 'SQUARE' && order.paymentUrl && (
								<NEButton
									unstyled
									primitive="pressable"
									onPress={() => void Linking.openURL(order.paymentUrl!).catch(() => undefined)}
									accessibilityRole="link"
								>
									<Text style={styles.link}>Continue to Square checkout</Text>
								</NEButton>
							)}
						</View>
					</View>
					<View style={styles.itemsHeader}>
						<Text style={styles.sectionTitle}>Item</Text>
						<Text style={styles.sectionTitle}>Amount</Text>
					</View>
					{order.items.map(item => (
						<View key={item.id} style={styles.item}>
							<View style={styles.itemCopy}>
								<Text style={styles.itemName}>{item.name}</Text>
								<Text style={styles.secondary}>{item.description}</Text>
								<Text style={styles.secondary}>
									{item.quantity} × CAD {Number(item.price).toFixed(2)}
								</Text>
							</View>
							<Text style={styles.amount}>CAD {(Number(item.price) * item.quantity).toFixed(2)}</Text>
						</View>
					))}
					{order.pricing && (
						<View style={styles.totals}>
							<View style={styles.totalRow}>
								<Text style={styles.secondary}>Subtotal</Text>
								<Text style={styles.text}>CAD {order.pricing.subtotal.toFixed(2)}</Text>
							</View>
							{Boolean(order.discountCode) && typeof order.pricing.discount === 'number' && (
								<View style={styles.totalRow}>
									<Text style={styles.secondary}>Discount ({order.discountCode})</Text>
									<Text style={styles.text}>−CAD {order.pricing.discount.toFixed(2)}</Text>
								</View>
							)}
							<View style={styles.totalRow}>
								<Text style={styles.secondary}>Shipping</Text>
								<Text style={styles.text}>CAD {order.pricing.shipping.toFixed(2)}</Text>
							</View>
							<View style={styles.totalRow}>
								<Text style={styles.secondary}>GST</Text>
								<Text style={styles.text}>CAD {order.pricing.gst.toFixed(2)}</Text>
							</View>
							<View style={styles.grandTotal}>
								<Text style={styles.total}>Total</Text>
								<Text style={styles.total}>CAD {order.pricing.total.toFixed(2)}</Text>
							</View>
						</View>
					)}
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {gap: 16},
	invoice: {backgroundColor: '#fff', borderWidth: 1, borderColor: '#dee2e6', borderRadius: 14, padding: 20},
	header: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'space-between',
		gap: 12,
		paddingBottom: 20,
		borderBottomWidth: 1,
		borderBottomColor: '#dee2e6',
	},
	headerCopy: {flex: 1, minWidth: 200, gap: 4},
	invoiceTitle: {fontSize: 20, fontWeight: '700', color: '#212529', marginBottom: 4},
	status: {color: '#0075ad', fontWeight: '600'},
	details: {flexDirection: 'row', flexWrap: 'wrap', gap: 20, paddingVertical: 20},
	detailBlock: {flex: 1, minWidth: 160},
	sectionTitle: {color: '#6c757d', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 8},
	text: {color: '#212529', paddingVertical: 2},
	secondary: {color: '#6c757d', paddingVertical: 2},
	itemsHeader: {flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#dee2e6'},
	item: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		gap: 12,
		paddingVertical: 14,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#dee2e6',
	},
	itemCopy: {flex: 1, minWidth: 0},
	itemName: {color: '#212529', fontWeight: '600'},
	amount: {color: '#212529', fontWeight: '600', textAlign: 'right'},
	totals: {alignSelf: 'flex-end', width: '100%', maxWidth: 320, paddingTop: 16, gap: 6},
	totalRow: {flexDirection: 'row', justifyContent: 'space-between', gap: 12},
	grandTotal: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		gap: 12,
		borderTopWidth: 1,
		borderTopColor: '#dee2e6',
		marginTop: 6,
		paddingTop: 12,
	},
	total: {color: '#212529', fontSize: 16, fontWeight: '700'},
	link: {color: '#0075ad', paddingVertical: 12},
});
