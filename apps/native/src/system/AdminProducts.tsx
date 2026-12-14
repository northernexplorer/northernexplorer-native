import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {Column, Spinner, Table} from '@northernexplorer/tools-web';
import {ProductType, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminProducts() {
	const router = useRouter();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', isAdmin ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <Spinner />;

	const columns: Column<ProductType>[] = [
		{key: 'name', title: 'Product', flex: 3},
		{
			key: 'price',
			title: 'Price',
			flex: 2,
			render: product => (
				<Text>
					{product.currencyCode} {product.price}
				</Text>
			),
		},
		{key: 'status', title: 'Status', flex: 2},
		{key: 'inventoryCount', title: 'Stock', flex: 1, render: product => <Text>{product.inventoryCount}</Text>},
	];

	return (
		<View style={styles.container}>
			<TouchableOpacity style={styles.addButton} onPress={() => router.push('/admin/products/create')} accessibilityRole="button">
				<Text style={styles.addButtonText}>Add Product</Text>
			</TouchableOpacity>
			{isOffline && <Text style={styles.message}>Offline. Products may be out of date.</Text>}
			{data ? (
				<Table
					data={data}
					columns={columns}
					keyExtractor={product => product.id}
					emptyText="No products found."
					onRowPress={product => router.push(`/admin/products/${product.id}`)}
				/>
			) : (
				<TouchableOpacity onPress={refetch} accessibilityRole="button">
					<Text style={styles.message}>Products unavailable. Retry</Text>
				</TouchableOpacity>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1, gap: 16},
	addButton: {alignSelf: 'flex-start', backgroundColor: '#0088cc', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 18},
	addButtonText: {color: '#fff', fontWeight: '600'},
	message: {fontSize: 14, color: '#b45309'},
});
