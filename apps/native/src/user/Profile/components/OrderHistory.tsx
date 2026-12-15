import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Spinner} from '@northernexplorer/tools-web';
import {useRouter} from 'expo-router';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {ProfileSection} from '~/user/Profile/components/ProfileSection';

export function OrderHistory() {
	const router = useRouter();
	const {isOffline} = useIsOffline();
	const {data: orders, loading, refetch} = useApiFetch('store', 'OrderController', 'getMine', {});

	if (loading && !orders && !isOffline) return <Spinner />;

	return (
		<ProfileSection title="Order history">
			{isOffline && <Text style={styles.secondary}>Offline. Orders may be out of date.</Text>}
			{!orders ? (
				<Pressable onPress={refetch} accessibilityRole="button" disabled={isOffline}>
					<Text style={styles.link}>Retry</Text>
				</Pressable>
			) : orders.length === 0 ? (
				<Text style={styles.secondary}>You have no orders yet.</Text>
			) : (
				orders.map(order => (
					<Pressable
						key={order.id}
						style={styles.order}
						accessibilityRole="link"
						accessibilityLabel={`View order ${order.id}`}
						onPress={() => router.push(`/user/${order.purchaser.username}/orders/${order.id}`)}
					>
						<View style={styles.row}>
							<Text style={styles.title}>{new Date(order.createdAt).toLocaleDateString()}</Text>
							<Text style={styles.status}>{order.status}</Text>
						</View>
						<Text style={styles.secondary}>Order ID: {order.id}</Text>
						{order.items.map(item => (
							<View key={item.id} style={styles.row}>
								<Text style={styles.item}>
									{item.name} × {item.quantity}
								</Text>
								<Text>CAD {(Number(item.price) * item.quantity).toFixed(2)}</Text>
							</View>
						))}
						{order.pricing && <Text style={styles.total}>Total: CAD {order.pricing.total.toFixed(2)}</Text>}
						<Text style={styles.link}>View order details</Text>
					</Pressable>
				))
			)}
		</ProfileSection>
	);
}

const styles = StyleSheet.create({
	order: {paddingVertical: 16, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#dee2e6'},
	row: {flexDirection: 'row', justifyContent: 'space-between', gap: 12},
	title: {fontSize: 15, fontWeight: '700', color: '#212529'},
	status: {fontSize: 13, fontWeight: '600', color: '#0075ad'},
	secondary: {fontSize: 13, color: '#6c757d', paddingVertical: 6},
	item: {flex: 1, color: '#212529'},
	total: {fontWeight: '700', color: '#212529', textAlign: 'right'},
	link: {color: '#0075ad', paddingVertical: 12},
});
