import {useRef, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {NEButton, NEDropdownField, NESpinner} from '@northernexplorer/ui';
import {OrderStatusEnum, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityContext';
import {alertStore} from '~/core/alertStore';
import {styles} from '~/layout/Layout/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

const statusOptions = Object.values(OrderStatusEnum).map(status => ({label: status, value: status}));

export function AdminOrderDetails() {
	const router = useRouter();
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('store', 'OrderController', 'getAll', isAdmin ? {} : null);
	const {mutate: updateStatus, loading: updating} = useApiMutation('store', 'OrderController', 'updateStatus');
	const {mutate: deleteOrder, loading: deleting} = useApiMutation('store', 'OrderController', 'delete');
	const [draft, setDraft] = useState<{id: string; status: OrderStatusEnum} | null>(null);
	const operationInProgress = useRef(false);
	const saving = updating || deleting;

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <NESpinner />;

	const order = data?.find(item => item.id === id);
	const handleDelete = () => {
		if (!order || isOffline || saving || operationInProgress.current) return;
		alertStore.showAlert({
			title: 'Delete Order',
			message:
				'Are you sure you want to permanently delete this order and all of its items? This does not cancel or refund any Square payment.',
			type: 'warning',
			buttons: [
				{text: 'Cancel', style: 'cancel'},
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						if (operationInProgress.current) return;
						operationInProgress.current = true;
						try {
							const result = await deleteOrder({id: order.id});
							if (result?.success) {
								alertStore.showAlert({message: 'Order deleted successfully.', type: 'success'});
								router.replace('/admin/orders');
							}
						} finally {
							operationInProgress.current = false;
						}
					},
				},
			],
		});
	};

	return (
		<ScrollView style={localStyles.container} contentContainerStyle={localStyles.content}>
			{isOffline && <Text style={localStyles.message}>Offline. Orders may be out of date.</Text>}
			{!data ? (
				<NEButton unstyled onPress={refetch} accessibilityRole="button">
					<Text style={localStyles.message}>Orders unavailable. Retry</Text>
				</NEButton>
			) : !order ? (
				<Text>Order not found.</Text>
			) : (
				<>
					<Text style={styles.title}>
						{order.purchaser.firstName} {order.purchaser.lastName}'s Order
					</Text>
					<View style={localStyles.order}>
						<View style={localStyles.card}>
							<Text style={localStyles.sectionTitle}>Order details</Text>
							<Text style={localStyles.secondary} selectable>
								Order {order.id}
							</Text>
							<Text style={localStyles.secondary}>Placed {new Date(order.createdAt).toLocaleString()}</Text>
						</View>
						<View style={localStyles.card}>
							<Text style={localStyles.sectionTitle}>Order status</Text>
							<Text style={localStyles.secondary}>Update the status as this order progresses.</Text>
							<View style={localStyles.statusField}>
								<NEDropdownField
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
						<View style={localStyles.card}>
							<Text style={localStyles.sectionTitle}>Customer</Text>
							<Text style={localStyles.itemName}>
								{order.purchaser.firstName} {order.purchaser.lastName}
							</Text>
							<Text style={localStyles.secondary}>@{order.purchaser.username}</Text>
							<Text style={localStyles.secondary} selectable>
								{order.purchaser.email}
							</Text>
						</View>
						<View style={localStyles.card}>
							<Text style={localStyles.sectionTitle}>Shipping address</Text>
							{order.shippingAddress ? (
								<>
									<Text style={localStyles.itemName}>{order.shippingAddress.fullName}</Text>
									<Text style={localStyles.secondary}>{order.shippingAddress.line1}</Text>
									{Boolean(order.shippingAddress.line2) && <Text style={localStyles.secondary}>{order.shippingAddress.line2}</Text>}
									<Text style={localStyles.secondary}>
										{order.shippingAddress.city}, {order.shippingAddress.region} {order.shippingAddress.postalCode}
									</Text>
									<Text style={localStyles.secondary}>{order.shippingAddress.country}</Text>
								</>
							) : (
								<Text style={localStyles.secondary}>Not provided</Text>
							)}
						</View>
						<View style={localStyles.card}>
							<Text style={localStyles.sectionTitle}>Payment</Text>
							<Text style={localStyles.secondary}>{order.paymentUrl ? 'Square' : 'Details unavailable'}</Text>
							{order.paymentUrl && (
								<Text style={localStyles.secondary} selectable>
									{order.paymentUrl}
								</Text>
							)}
						</View>
						<View style={localStyles.card}>
							<Text style={localStyles.sectionTitle}>Items</Text>
							{order.items.map(item => (
								<View key={item.id} style={localStyles.item}>
									<View style={localStyles.itemDetails}>
										<Text style={localStyles.itemName}>{item.name}</Text>
										<Text style={localStyles.secondary}>{item.description}</Text>
									</View>
									<Text style={localStyles.itemPrice}>
										{item.quantity} × CAD {item.price}
									</Text>
								</View>
							))}
						</View>
						{order.pricing && (
							<View style={localStyles.card}>
								<Text style={localStyles.sectionTitle}>Order total</Text>
								<Text style={localStyles.secondary}>Subtotal: CAD {order.pricing.subtotal.toFixed(2)}</Text>
								{Boolean(order.discountCode) && typeof order.pricing.discount === 'number' && (
									<Text style={localStyles.secondary}>Discount: −CAD {order.pricing.discount.toFixed(2)}</Text>
								)}
								<Text style={localStyles.secondary}>Shipping: CAD {order.pricing.shipping.toFixed(2)}</Text>
								<Text style={localStyles.secondary}>GST: CAD {order.pricing.gst.toFixed(2)}</Text>
								<Text style={localStyles.itemName}>Total: CAD {order.pricing.total.toFixed(2)}</Text>
							</View>
						)}
						<NEButton
							unstyled
							style={[localStyles.saveButton, (isOffline || saving) && localStyles.saveButtonDisabled]}
							disabled={isOffline || saving}
							accessibilityRole="button"
							onPress={async () => {
								if (operationInProgress.current || isOffline) return;
								operationInProgress.current = true;
								try {
									const result = await updateStatus({id: order.id, status: draft?.id === order.id ? draft.status : order.status});
									if (result?.success) {
										alertStore.showAlert({message: 'Order updated successfully.', type: 'success'});
										await refetch();
									}
								} finally {
									operationInProgress.current = false;
								}
							}}
						>
							<Text style={localStyles.saveButtonText}>{saving ? 'Saving...' : 'Save Order'}</Text>
						</NEButton>
						<NEButton
							unstyled
							style={[localStyles.deleteButton, (isOffline || saving) && localStyles.saveButtonDisabled]}
							disabled={isOffline || saving}
							accessibilityRole="button"
							onPress={handleDelete}
						>
							<Text style={localStyles.deleteButtonText}>{deleting ? 'Deleting...' : 'Delete Order'}</Text>
						</NEButton>
					</View>
				</>
			)}
		</ScrollView>
	);
}

const localStyles = StyleSheet.create({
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
	deleteButton: {alignSelf: 'flex-end', backgroundColor: '#dc2626', borderRadius: 6, paddingHorizontal: 20, paddingVertical: 12},
	saveButtonDisabled: {opacity: 0.5},
	saveButtonText: {color: '#fff', fontWeight: '600'},
	deleteButtonText: {color: '#fff', fontWeight: '600'},
	message: {fontSize: 14, color: '#b45309'},
});
