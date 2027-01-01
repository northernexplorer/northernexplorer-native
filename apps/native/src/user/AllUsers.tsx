import {StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {RolesEnum} from '@northernexplorer/types';
import {Column, NESpinner, NETable} from '@northernexplorer/ui';
import {Pagination} from '~/core/Pagination';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useApiFetch} from '~/core/useApiFetch';
import {getSubscriptionColors} from '~/user/subscriptionColors';
import {formatRoleLabel} from '~/user/roleLabels';

const limit = 20;

export function AllUsers() {
	const router = useRouter();
	const authentication = useAuthentication();
	const params = useLocalSearchParams<{page?: string; role?: string}>();
	const page = Math.max(1, parseInt(params.page || '1', 10) || 1);
	const role = Object.values(RolesEnum).find(value => value === params.role);

	const offset = (page - 1) * limit;

	const {data: result, loading} = useApiFetch('user', 'UserController', 'getAllPaginated', {
		limit,
		offset,
		role,
	});
	const users = result?.items;

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
	if (loading) return <NESpinner />;

	type UserItem = NonNullable<typeof users>[number];

	const columns: Column<UserItem>[] = [
		{
			key: 'name',
			title: 'User',
			flex: 3,
			render: user => (
				<View style={{paddingRight: 12}}>
					<Text style={styles.userName} numberOfLines={1}>
						{user.firstName} {user.lastName}
					</Text>
					<Text style={styles.userEmail} numberOfLines={1}>
						{user.email}
					</Text>
				</View>
			),
		},
		{
			key: 'role',
			title: 'Role',
			flex: 2,
			render: user => <Text style={styles.roleText}>{user.roles?.map(formatRoleLabel).join(', ')}</Text>,
		},
		{
			key: 'status',
			title: 'Status',
			flex: 2,
			render: user => (
				<Text style={user.isActive !== false ? styles.activeText : styles.inactiveText}>
					{user.isActive !== false ? 'Active' : 'Inactive'}
				</Text>
			),
		},
		{
			key: 'subscription',
			title: 'Subscription Status',
			flex: 2,
			render: user => {
				const subscriptionLevelName = user.subscriptionStatus || user.subscription?.subscriptionLevel?.name || 'Core';
				const subscriptionColors = getSubscriptionColors(subscriptionLevelName);
				return (
					<View style={[styles.roleBadge, subscriptionColors]}>
						<Text style={[styles.roleText, {color: subscriptionColors.borderColor}]}>{subscriptionLevelName}</Text>
					</View>
				);
			},
		},
		{
			key: 'registered',
			title: 'Registered At',
			flex: 2,
			render: user => <Text style={styles.roleText}>{new Date(user.createdAt).toLocaleDateString()}</Text>,
		},
		{
			key: 'lastActive',
			title: 'Last Active',
			flex: 2,
			render: user => <Text style={styles.roleText}>{user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Never'}</Text>,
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
			<NETable
				data={users}
				columns={columns}
				keyExtractor={user => user.id}
				emptyText="No users found."
				emptyIcon="people-outline"
				onRowPress={user => router.push(`/user/${user.username}`)}
			/>

			<Pagination limit={limit} itemCount={users?.length || 0} totalCount={result?.totalCount} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	userName: {
		fontSize: 14,
		fontWeight: '600',
		color: '#212529',
	},
	userEmail: {
		fontSize: 12,
		color: '#6c757d',
		marginTop: 2,
	},
	roleBadge: {
		alignSelf: 'flex-start',
		paddingHorizontal: 8,
		paddingVertical: 3,
		borderRadius: 6,
		borderWidth: 1,
	},
	roleText: {
		fontSize: 12,
		fontWeight: '500',
		color: '#495057',
		textTransform: 'capitalize',
	},
	activeText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#2b8a3e',
	},
	inactiveText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#c92a2a',
	},
});
