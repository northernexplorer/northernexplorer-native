import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {Column, Spinner, Table} from '@northernexplorer/tools-web';
import {AdminArticleCategoryType, RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityProvider';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminArticleCategories() {
	const router = useRouter();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const {data: categories, loading, error, refetch} = useApiFetch('system', 'ArticleController', 'getAdminCategories', isAdmin ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !categories && !isOffline) return <Spinner />;

	const columns: Column<AdminArticleCategoryType>[] = [
		{key: 'name', title: 'Category', flex: 2},
		{
			key: 'path',
			title: 'Path',
			flex: 4,
			render: category => <Text style={styles.path}>{category.categoryPath.map(item => item.name).join(' › ')}</Text>,
		},
	];

	return (
		<View style={styles.container}>
			{isOffline && <Text style={styles.message}>Offline. Categories may be out of date.</Text>}
			{error && (
				<TouchableOpacity onPress={refetch}>
					<Text style={styles.message}>{error.message} — Retry</Text>
				</TouchableOpacity>
			)}
			{categories ? (
				<Table
					data={categories.filter(category => category.categoryPath.length > 1)}
					columns={columns}
					keyExtractor={category => category.id}
					emptyText="No editable article categories found."
					onRowPress={category => router.push(`/admin/article-categories/${category.id}`)}
				/>
			) : (
				!error && <Text style={styles.message}>Categories are unavailable. Connect to the server and try again.</Text>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1, gap: 16},
	message: {fontSize: 14, color: '#b45309'},
	path: {fontSize: 12, color: '#495057'},
});
