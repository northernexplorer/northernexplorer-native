import {StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams} from 'expo-router';
import {Column, NESpinner, NETable} from '@northernexplorer/ui';
import {RolesEnum, TopExplorerPeriod, TopExplorerType} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

type RankedExplorer = TopExplorerType & {rank: number};

export function AdminTopExplorers() {
	const params = useLocalSearchParams<{period?: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const period: TopExplorerPeriod = params.period === 'last30Days' ? 'last30Days' : params.period === 'last90Days' ? 'last90Days' : 'allTime';
	const {data, loading} = useApiFetch('user', 'UserController', 'getTopExplorers', isAdmin ? {period} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading && !data) return <NESpinner />;

	const days = period === 'last30Days' ? 30 : 90;
	const title = period === 'allTime' ? 'Top Explorers - All Time' : `Top Explorers - Last ${days} days`;
	const explorers: RankedExplorer[] = (data ?? []).map((explorer, index) => ({...explorer, rank: index + 1}));
	const columns: Column<RankedExplorer>[] = [
		{key: 'rank', title: 'Rank', width: 70, render: explorer => <Text>{explorer.rank}</Text>},
		{
			key: 'username',
			title: 'Explorer',
			flex: 3,
			render: explorer => (
				<View>
					<Text style={styles.name}>
						{explorer.firstName} {explorer.lastName}
					</Text>
					<Text style={styles.username}>@{explorer.username}</Text>
				</View>
			),
		},
		{key: 'score', title: period === 'allTime' ? 'Total Score' : 'Score Change', flex: 1},
	];

	return (
		<View style={styles.container}>
			<Text style={styles.title}>{title}</Text>
			{period !== 'allTime' && (
				<Text style={styles.note}>
					{days}-day totals include score changes recorded since score tracking was installed; earlier score history is unavailable.
				</Text>
			)}
			<NETable
				data={explorers}
				columns={columns}
				keyExtractor={explorer => explorer.id}
				emptyText={period === 'allTime' ? 'No explorers found.' : `No score changes recorded in the last ${days} days.`}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1, gap: 16},
	title: {fontSize: 20, fontWeight: '700', color: '#212529'},
	name: {fontSize: 14, fontWeight: '600', color: '#212529'},
	username: {fontSize: 12, color: '#6c757d'},
	note: {fontSize: 13, lineHeight: 18, color: '#6c757d'},
});
