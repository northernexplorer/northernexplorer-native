import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams} from 'expo-router';
import {Spinner} from '@northernexplorer/tools-web';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileSection} from '~/user/Profile/components/ProfileSection';

export function OrderDetails() {
	const {username, id} = useLocalSearchParams<{username: string; id: string}>();
	const authentication = useAuthentication();
	const isOwner = authentication?.username === username;
	const {isOffline} = useIsOffline();
	const {data: orders, loading, refetch} = useApiFetch('store', 'OrderController', 'getMine', isOwner ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isOwner) return <Redirect href="404" />;
	if (loading && !orders && !isOffline) return <Spinner />;

	const order = orders?.find(item => item.id === id);
	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.secondary}>Offline. Orders may be out of date.</Text>}
			{!orders ? (
				<Pressable onPress={refetch} accessibilityRole="button" disabled={isOffline}>
					<Text style={styles.link}>Retry</Text>
				</Pressable>
			) : !order ? (
				<Text>Order not found.</Text>
			) : (
				<>
					<ProfileSection title="Order details">
						<Text style={styles.text}>Order ID: {order.id}</Text>
						<Text style={styles.text}>Placed: {new Date(order.createdAt).toLocaleString()}</Text>
						<Text style={styles.text}>Status: {order.status}</Text>
					</ProfileSection>
					<ProfileSection title="Shipping address">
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
					</ProfileSection>
					<ProfileSection title="Payment option">
						<Text style={styles.text}>{order.paymentMethod === 'E_TRANSFER' ? 'E-transfer' : 'Not provided'}</Text>
					</ProfileSection>
					<ProfileSection title="Items">
						{order.items.map(item => (
							<View key={item.id} style={styles.item}>
								<Text style={styles.text}>
									{item.name} × {item.quantity}
								</Text>
								<Text style={styles.secondary}>{item.description}</Text>
								<Text style={styles.text}>CAD {(Number(item.price) * item.quantity).toFixed(2)}</Text>
							</View>
						))}
					</ProfileSection>
					{order.pricing && (
						<ProfileSection title="Order total">
							<Text style={styles.text}>Subtotal: CAD {order.pricing.subtotal.toFixed(2)}</Text>
							{Boolean(order.discountCode) && typeof order.pricing.discount === 'number' && (
								<Text style={styles.text}>
									Discount{order.discountCode ? ` (${order.discountCode})` : ''}: −CAD {order.pricing.discount.toFixed(2)}
								</Text>
							)}
							<Text style={styles.text}>Shipping: CAD {order.pricing.shipping.toFixed(2)}</Text>
							<Text style={styles.text}>GST: CAD {order.pricing.gst.toFixed(2)}</Text>
							<Text style={styles.total}>Total: CAD {order.pricing.total.toFixed(2)}</Text>
						</ProfileSection>
					)}
				</>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {gap: 16},
	text: {color: '#212529', paddingVertical: 4},
	secondary: {color: '#6c757d', paddingVertical: 4},
	item: {paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#dee2e6'},
	total: {color: '#212529', fontWeight: '700', paddingVertical: 4},
	link: {color: '#0075ad', paddingVertical: 12},
});
