import {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {PointOfInterestTypeEnum, RolesEnum, VisitedFilterEnum} from '@northernexplorer/types';
import {SearchResults} from './SearchResults';
import {useMap} from '~/location/state/map/useMap';
import {usePermissions} from '~/user/state/subscription';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {getMaxSiteDifficultyIndex} from '~/location/lib/siteDifficulty';

export * from './SearchSidebar';

export type SearchFilters = {
	selectedPoiTypes: PointOfInterestTypeEnum[];
	visitedFilter: VisitedFilterEnum;
	minRating: number | null;
	minDifficultyIndex: number;
	maxDifficultyIndex: number;
	minCostIndex: number;
	maxCostIndex: number;
	listIds: string[];
	showDrafts: boolean;
};

export function Search() {
	const [searchText, setSearchText] = useState('');
	const [query, setQuery] = useState('');
	const [hasSubmitted, setHasSubmitted] = useState(false);
	const [page, setPage] = useState(1);
	const [searchVersion, setSearchVersion] = useState(0);
	const mapState = useMap();
	const permissions = usePermissions();
	const authentication = useAuthentication();
	const maxAllowedDifficultyIndex = getMaxSiteDifficultyIndex(!!permissions?.navigation.useRemoteDifficulty);
	const isAdmin = !!authentication?.roles?.includes(RolesEnum.Admin);
	const listIds = authentication?.userId && mapState.listFilterUserId === authentication.userId ? mapState.selectedListIds : [];
	const filters: SearchFilters = {
		selectedPoiTypes: mapState.selectedPoiTypes,
		visitedFilter: mapState.visitedFilter,
		minRating: mapState.minRating,
		minDifficultyIndex: mapState.minDifficultyIndex,
		maxDifficultyIndex: mapState.maxDifficultyIndex ?? maxAllowedDifficultyIndex,
		minCostIndex: mapState.minCostIndex,
		maxCostIndex: mapState.maxCostIndex,
		listIds,
		showDrafts: isAdmin && mapState.showDrafts,
	};
	const filtersKey = JSON.stringify(filters);

	useEffect(() => {
		setPage(1);
	}, [filtersKey]);

	const handleSearch = () => {
		setPage(1);
		setQuery(searchText.trim());
		setHasSubmitted(true);
		setSearchVersion(version => version + 1);
	};

	const retrySearch = () => setSearchVersion(version => version + 1);

	return (
		<ScrollView style={styles.scrollView} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
			<View style={styles.searchForm}>
				<TextInput
					accessibilityLabel="Search destinations"
					placeholder="Search destinations by name or description"
					placeholderTextColor="#94a3b8"
					returnKeyType="search"
					value={searchText}
					onChangeText={setSearchText}
					onSubmitEditing={handleSearch}
					style={styles.searchInput}
				/>
				<Pressable accessibilityRole="button" onPress={handleSearch} style={styles.searchButton}>
					<MaterialCommunityIcons name="magnify" size={20} color="#ffffff" />
					<Text style={styles.searchButtonText}>Search</Text>
				</Pressable>
			</View>

			{!hasSubmitted ? (
				<View style={styles.messageCard}>
					<MaterialCommunityIcons name="map-search-outline" size={42} color="#94a3b8" />
					<Text style={styles.messageTitle}>Find a destination</Text>
					<Text style={styles.messageSubtitle}>
						Search by name or description, or submit an empty search to browse using these filters.
					</Text>
				</View>
			) : (
				<SearchResults
					key={`${searchVersion}:${page}:${query}:${filtersKey}`}
					query={query}
					page={page}
					filters={filters}
					onPageChange={setPage}
					onRetry={retrySearch}
				/>
			)}
		</ScrollView>
	);
}

export const styles = StyleSheet.create({
	scrollView: {
		flex: 1,
	},
	container: {
		padding: 16,
		gap: 16,
	},
	searchForm: {
		flexDirection: 'row',
		gap: 8,
	},
	searchInput: {
		flex: 1,
		minWidth: 0,
		backgroundColor: '#ffffff',
		borderWidth: 1,
		borderColor: '#cbd5e1',
		borderRadius: 10,
		paddingHorizontal: 14,
		paddingVertical: 11,
		color: '#0f172a',
		fontSize: 15,
	},
	searchButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: '#0284c7',
		borderRadius: 10,
		paddingHorizontal: 16,
	},
	searchButtonText: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '700',
	},
	list: {
		gap: 12,
	},
	messageCard: {
		backgroundColor: '#ffffff',
		borderRadius: 14,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		padding: 32,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	messageTitle: {
		color: '#0f172a',
		fontSize: 16,
		fontWeight: '700',
		marginTop: 4,
	},
	messageSubtitle: {
		color: '#64748b',
		fontSize: 13,
		textAlign: 'center',
		maxWidth: 360,
		lineHeight: 18,
	},
	retryButton: {
		marginTop: 8,
		paddingHorizontal: 16,
		paddingVertical: 9,
		borderRadius: 8,
		backgroundColor: '#0284c7',
	},
	retryButtonText: {
		color: '#ffffff',
		fontSize: 13,
		fontWeight: '700',
	},
	pagination: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
	},
	pageButton: {
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 8,
		backgroundColor: '#e0f2fe',
	},
	pageButtonText: {
		color: '#0369a1',
		fontSize: 13,
		fontWeight: '700',
	},
	pageLabel: {
		color: '#475569',
		fontSize: 13,
		fontWeight: '600',
	},
});
