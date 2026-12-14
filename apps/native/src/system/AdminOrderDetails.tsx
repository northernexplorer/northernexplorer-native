import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams} from 'expo-router';
import {Spinner} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminOrderDetails() {
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('store', 'OrderController', 'getAll', isAdmin ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <Spinner />;

	const order = data?.find(item => item.id === id);
	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.message}>Offline. Orders may be out of date.</Text>}
			{!data ? (
				<TouchableOpacity onPress={refetch} accessibilityRole="button">
					<Text style={styles.message}>Orders unavailable. Retry</Text>
				</TouchableOpacity>
			) : !order ? (
				<Text>Order not found.</Text>
			) : (
				<View style={styles.order}>
					<Text style={styles.heading}>Order {order.id}</Text>
					<Text>{new Date(order.createdAt).toLocaleString()}</Text>
					<Text>
						{order.purchaser.firstName} {order.purchaser.lastName} ({order.purchaser.username})
					</Text>
					<Text>{order.purchaser.email}</Text>
					{order.items.map(item => (
						<View key={item.id} style={styles.item}>
							<Text style={styles.heading}>{item.name}</Text>
							<Text>{item.description}</Text>
							<Text>
								{item.quantity} × {item.currencyCode} {item.price}
							</Text>
						</View>
					))}
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1, gap: 16},
	order: {gap: 4, padding: 12, borderWidth: 1, borderColor: '#dee2e6', borderRadius: 6},
	heading: {fontWeight: '600'},
	item: {gap: 4, marginTop: 8},
	message: {fontSize: 14, color: '#b45309'},
});
