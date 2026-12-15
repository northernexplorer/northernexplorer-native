import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {Column, Spinner, Table} from '@northernexplorer/tools-web';
import {OrderType, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminOrders() {
	const router = useRouter();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('store', 'OrderController', 'getAll', isAdmin ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <Spinner />;

	const columns: Column<OrderType>[] = [
		{
			key: 'id',
			title: 'Order',
			flex: 3,
			render: order => (
				<Text>
					{order.purchaser.firstName} {order.purchaser.lastName}'s Order
				</Text>
			),
		},
		{key: 'createdAt', title: 'Date', flex: 2, render: order => <Text>{new Date(order.createdAt).toLocaleString()}</Text>},
		{
			key: 'amount',
			title: 'Subtotal',
			flex: 2,
			render: order => {
				const total = order.items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
				return <Text>{order.items.length ? `CAD ${total.toFixed(2)}` : '—'}</Text>;
			},
		},
		{key: 'status', title: 'Status', flex: 1},
		{
			key: 'purchaser',
			title: 'Email',
			flex: 2,
			render: order => <Text>{order.purchaser.email}</Text>,
		},
	];

	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.message}>Offline. Orders may be out of date.</Text>}
			{data ? (
				<Table
					data={data}
					columns={columns}
					keyExtractor={order => order.id}
					emptyText="No orders found."
					onRowPress={order => router.push(`/admin/orders/${order.id}`)}
				/>
			) : (
				<TouchableOpacity onPress={refetch} accessibilityRole="button">
					<Text style={styles.message}>Orders unavailable. Retry</Text>
				</TouchableOpacity>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1, gap: 16},
	message: {fontSize: 14, color: '#b45309'},
});
