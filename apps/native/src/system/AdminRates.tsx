import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect} from 'expo-router';
import {Column, Spinner, Table} from '@northernexplorer/tools-web';
import {RateType, RateTypeEnum, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminRates() {
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data, loading, refetch} = useApiFetch('system', 'RateController', 'getAll', isAdmin ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data && !isOffline) return <Spinner />;

	const columns: Column<RateType>[] = [
		{key: 'type', title: 'Type', flex: 2, render: rate => <Text>{rate.type === RateTypeEnum.Shipping ? 'Shipping' : rate.type}</Text>},
		{key: 'rate', title: 'Rate', flex: 2, render: rate => <Text>{rate.rate}</Text>},
		{
			key: 'effectiveDate',
			title: 'Effective date',
			flex: 2,
			render: rate => <Text>{new Date(rate.effectiveDate).toISOString().slice(0, 10)}</Text>,
		},
	];

	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.message}>Offline. Rates may be out of date.</Text>}
			{data ? (
				<Table data={data} columns={columns} keyExtractor={rate => rate.id} emptyText="No rates found." />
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
