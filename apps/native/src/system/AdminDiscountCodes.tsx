import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect} from 'expo-router';
import {Column, Spinner, Table} from '@northernexplorer/tools-web';
import {DiscountCodeType, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminDiscountCodes() {
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('store', 'DiscountCodeController', 'getAll', isAdmin ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <Spinner />;

	const columns: Column<DiscountCodeType>[] = [
		{key: 'code', title: 'Code', flex: 3},
		{key: 'kind', title: 'Kind', flex: 2},
		{key: 'target', title: 'Target', flex: 2},
		{key: 'value', title: 'Value', flex: 2, render: discount => <Text>{discount.value}</Text>},
	];

	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.message}>Offline. Discount codes may be out of date.</Text>}
			{data ? (
				<Table data={data} columns={columns} keyExtractor={discount => discount.id} emptyText="No discount codes found." />
			) : (
				<TouchableOpacity onPress={refetch} accessibilityRole="button">
					<Text style={styles.message}>Retry</Text>
				</TouchableOpacity>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1, gap: 16},
	message: {fontSize: 14, color: '#b45309'},
});
