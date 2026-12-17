import {useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams} from 'expo-router';
import {NEDropdownField as DropdownField, NESpinner as Spinner} from '@northernexplorer/tools-web';
import {OrderStatusEnum, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityContext';
import {alertStore} from '~/core/alertStore';
import {styles as layoutStyles} from '~/layout/Layout/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

const statusOptions = Object.values(OrderStatusEnum).map(status => ({label: status, value: status}));

export function AdminOrderDetails() {
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('store', 'OrderController', 'getAll', isAdmin ? {} : null);
	const {mutate: updateStatus, loading: saving} = useApiMutation('store', 'OrderController', 'updateStatus');
	const [draft, setDraft] = useState<{id: string; status: OrderStatusEnum} | null>(null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <Spinner />;

	const order = data?.find(item => item.id === id);
	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.content}>
			{isOffline && <Text style={styles.message}>Offline. Orders may be out of date.</Text>}
			{!data ? (
				<TouchableOpacity onPress={refetch} accessibilityRole="button">
					<Text style={styles.message}>Orders unavailable. Retry</Text>
				</TouchableOpacity>
			) : !order ? (
				<Text>Order not found.</Text>
			) : (
				<>
					<Text style={layoutStyles.title}>
						{order.purchaser.firstName} {order.purchaser.lastName}'s Order
					</Text>
					<View style={styles.order}>
						<View style={styles.card}>
							<Text style={styles.sectionTitle}>Order details</Text>
							<Text style={styles.secondary} selectable>
								Order {order.id}
							</Text>
							<Text style={styles.secondary}>Placed {new Date(order.createdAt).toLocaleString()}</Text>
						</View>
						<View style={styles.card}>
							<Text style={styles.sectionTitle}>Order status</Text>
							<Text style={styles.secondary}>Update the status as this order progresses.</Text>
							<View style={styles.statusField}>
								<DropdownField
									fieldName="status"
									label="Status"
									value={draft?.id === order.id ? draft.status : order.status}
									options={statusOptions}
									disabled={isOffline || saving}
									loading={saving}
									updateField={(_field, status) => setDraft({id: order.id, status})}
								/>
							</View>
						</View>
						<View style={styles.card}>
							<Text style={styles.sectionTitle}>Customer</Text>
							<Text style={styles.itemName}>
								{order.purchaser.firstName} {order.purchaser.lastName}
							</Text>
							<Text style={styles.secondary}>@{order.purchaser.username}</Text>
							<Text style={styles.secondary} selectable>
								{order.purchaser.email}
							</Text>
						</View>
						<View style={styles.card}>
							<Text style={styles.sectionTitle}>Shipping address</Text>
							{order.shippingAddress ? (
								<>
									<Text style={styles.itemName}>{order.shippingAddress.fullName}</Text>
									<Text style={styles.secondary}>{order.shippingAddress.line1}</Text>
									{Boolean(order.shippingAddress.line2) && <Text style={styles.secondary}>{order.shippingAddress.line2}</Text>}
									<Text style={styles.secondary}>
										{order.shippingAddress.city}, {order.shippingAddress.region} {order.shippingAddress.postalCode}
									</Text>
									<Text style={styles.secondary}>{order.shippingAddress.country}</Text>
								</>
							) : (
								<Text style={styles.secondary}>Not provided</Text>
							)}
						</View>
						<View style={styles.card}>
							<Text style={styles.sectionTitle}>Payment option</Text>
							<Text style={styles.secondary}>{order.paymentMethod === 'E_TRANSFER' ? 'E-transfer' : 'Not provided'}</Text>
						</View>
						<View style={styles.card}>
							<Text style={styles.sectionTitle}>Items</Text>
							{order.items.map(item => (
								<View key={item.id} style={styles.item}>
									<View style={styles.itemDetails}>
										<Text style={styles.itemName}>{item.name}</Text>
										<Text style={styles.secondary}>{item.description}</Text>
									</View>
									<Text style={styles.itemPrice}>
										{item.quantity} × CAD {item.price}
									</Text>
								</View>
							))}
						</View>
						{order.pricing && (
							<View style={styles.card}>
								<Text style={styles.sectionTitle}>Order total</Text>
								<Text style={styles.secondary}>Subtotal: CAD {order.pricing.subtotal.toFixed(2)}</Text>
								{Boolean(order.discountCode) && typeof order.pricing.discount === 'number' && (
									<Text style={styles.secondary}>Discount: −CAD {order.pricing.discount.toFixed(2)}</Text>
								)}
								<Text style={styles.secondary}>Shipping: CAD {order.pricing.shipping.toFixed(2)}</Text>
								<Text style={styles.secondary}>GST: CAD {order.pricing.gst.toFixed(2)}</Text>
								<Text style={styles.itemName}>Total: CAD {order.pricing.total.toFixed(2)}</Text>
							</View>
						)}
						<TouchableOpacity
							style={[styles.saveButton, (isOffline || saving) && styles.saveButtonDisabled]}
							disabled={isOffline || saving}
							accessibilityRole="button"
							onPress={async () => {
								const result = await updateStatus({id: order.id, status: draft?.id === order.id ? draft.status : order.status});
								if (result?.success) {
									alertStore.showAlert({message: 'Order updated successfully.', type: 'success'});
									await refetch();
								}
							}}
						>
							<Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Order'}</Text>
						</TouchableOpacity>
					</View>
				</>
			)}
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1},
	content: {gap: 16, paddingBottom: 32},
	order: {gap: 16, width: '100%', maxWidth: 800},
	card: {backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 20, gap: 8},
	sectionTitle: {color: '#0f172a', fontSize: 17, fontWeight: '700', marginBottom: 4},
	secondary: {color: '#64748b', fontSize: 14, lineHeight: 20},
	statusField: {width: '100%', maxWidth: 280, marginTop: 8},
	item: {
		borderTopWidth: 1,
		borderTopColor: '#e2e8f0',
		paddingTop: 16,
		marginTop: 4,
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
		justifyContent: 'space-between',
	},
	itemDetails: {flex: 1, minWidth: 180, gap: 4},
	itemName: {color: '#1e293b', fontSize: 15, fontWeight: '600'},
	itemPrice: {color: '#334155', fontSize: 14, fontWeight: '600'},
	saveButton: {alignSelf: 'flex-end', backgroundColor: '#0088cc', borderRadius: 6, paddingHorizontal: 20, paddingVertical: 12},
	saveButtonDisabled: {opacity: 0.5},
	saveButtonText: {color: '#fff', fontWeight: '600'},
	message: {fontSize: 14, color: '#b45309'},
});
