import {NEButton} from '@northernexplorer/ui';
import {useEffect, useRef, useState} from 'react';
import {ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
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
	const router = useRouter();
	const params = useLocalSearchParams<{query?: string; page?: string; submitted?: string}>();
	const query = params.query ?? '';
	const hasSubmitted = params.submitted === '1' || params.query !== undefined;
	const parsedPage = params.page && /^\d+$/.test(params.page) ? Number(params.page) : 1;
	const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
	const [searchText, setSearchText] = useState(query);
	const [searchVersion, setSearchVersion] = useState(0);
	const previousFiltersKey = useRef<string | null>(null);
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
		setSearchText(query);
	}, [query]);

	useEffect(() => {
		if (previousFiltersKey.current !== null && previousFiltersKey.current !== filtersKey) {
			router.setParams({page: undefined});
		}
		previousFiltersKey.current = filtersKey;
	}, [filtersKey, router]);

	const handleSearch = () => {
		const trimmedQuery = searchText.trim();
		setSearchText(trimmedQuery);
		router.setParams({query: trimmedQuery, submitted: '1', page: undefined});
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
				<NEButton unstyled primitive="pressable" accessibilityRole="button" onPress={handleSearch} style={styles.searchButton}>
					<MaterialCommunityIcons name="magnify" size={20} color="#ffffff" />
					<Text style={styles.searchButtonText}>Search</Text>
				</NEButton>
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
					onPageChange={newPage => router.setParams({page: newPage === 1 ? undefined : String(newPage)})}
					onRetry={retrySearch}
				/>
			)}
		</ScrollView>
	);
}

const styles = StyleSheet.create({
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
});
