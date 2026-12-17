import {View, Text, StyleSheet} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {NESpinner as Spinner, Column, NETable as Table} from '@northernexplorer/tools-web';
import {Pagination} from '~/core/Pagination';
import {RolesEnum} from '@northernexplorer/types';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useApiFetch} from '~/core/useApiFetch';

const limit = 20;

export function Organizations() {
	const router = useRouter();
	const params = useLocalSearchParams<{page?: string}>();
	const page = Math.max(1, parseInt(params.page || '1', 10) || 1);
	const authentication = useAuthentication();

	const {data: organizations, loading} = useApiFetch('location', 'OrganizationController', 'getAll', {});

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
	if (loading) return <Spinner />;

	const pageOrganizations = organizations?.slice((page - 1) * limit, page * limit);
	type OrgItem = NonNullable<typeof organizations>[number];

	const columns: Column<OrgItem>[] = [
		{
			key: 'name',
			title: 'Organization Name',
			flex: 1.5,
			render: org => (
				<Text style={styles.nameText} numberOfLines={1}>
					{org.name}
				</Text>
			),
		},
		{
			key: 'regions',
			title: 'Regions',
			flex: 2,
			render: org => {
				const regionNames = org.regions?.map(r => r.name).filter(Boolean);
				const displayText = regionNames && regionNames.length > 0 ? regionNames.join(', ') : '-';
				return (
					<Text style={styles.regionsText} numberOfLines={2}>
						{displayText}
					</Text>
				);
			},
		},
		{
			key: 'action',
			width: 30,
			align: 'right',
			render: () => <Ionicons name="chevron-forward" size={18} color="#adb5bd" />,
		},
	];

	return (
		<View style={styles.container}>
			<Table
				data={pageOrganizations}
				columns={columns}
				keyExtractor={org => org.id}
				emptyText="No organizations found."
				emptyIcon="business-outline"
				onRowPress={org => router.push(`/admin/edit-organization/${org.id}`)}
			/>
			<Pagination limit={limit} itemCount={pageOrganizations?.length || 0} totalCount={organizations?.length} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	nameText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#212529',
	},
	regionsText: {
		fontSize: 13,
		color: '#6c757d',
	},
});
