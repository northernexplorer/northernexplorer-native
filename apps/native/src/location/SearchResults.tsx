import {NEButton} from '@northernexplorer/ui';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {type SearchFilters} from './Search';
import {useApiFetch} from '~/core/useApiFetch';
import {useIsOffline} from '~/core/ConnectivityContext';
import {DestinationCard} from '~/location/DestinationList/DestinationCard';

const PAGE_SIZE = 20;

type SearchResultsProps = {
	query: string;
	page: number;
	filters: SearchFilters;
	onPageChange: (page: number) => void;
	onRetry: () => void;
};

export function SearchResults({query, page, filters, onPageChange, onRetry}: SearchResultsProps) {
	const {data, loading, error} = useApiFetch('location', 'PointOfInterestController', 'search', {
		query,
		limit: PAGE_SIZE + 1,
		offset: (page - 1) * PAGE_SIZE,
		...filters,
	});
	const {isOffline} = useIsOffline();
	const sites = data?.slice(0, PAGE_SIZE) ?? [];
	const hasNextPage = (data?.length ?? 0) > PAGE_SIZE;
	const hasError = !!error || (!loading && isOffline && data === null);

	return (
		<>
			{loading ? (
				<View style={styles.messageCard}>
					<ActivityIndicator size="small" color="#0284c7" />
					<Text style={styles.messageTitle}>Searching destinations</Text>
				</View>
			) : hasError ? (
				<View style={styles.messageCard}>
					<MaterialCommunityIcons name="alert-circle-outline" size={42} color="#dc2626" />
					<Text style={styles.messageTitle}>Search failed</Text>
					<Text style={styles.messageSubtitle}>We couldn’t load destinations. Check your connection and try again.</Text>
					<NEButton unstyled primitive="pressable" accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
						<Text style={styles.retryButtonText}>Try again</Text>
					</NEButton>
				</View>
			) : sites.length === 0 ? (
				<View style={styles.messageCard}>
					<MaterialCommunityIcons name="map-search-outline" size={42} color="#94a3b8" />
					<Text style={styles.messageTitle}>No destinations found</Text>
					<Text style={styles.messageSubtitle}>Try another search term.</Text>
				</View>
			) : (
				<>
					<View style={styles.list}>
						{sites.map(site => (
							<DestinationCard key={site.id} site={site} userCoords={null} searchQuery={query} />
						))}
					</View>
					<View style={styles.pagination}>
						{page > 1 && (
							<NEButton
								unstyled
								primitive="pressable"
								accessibilityRole="button"
								onPress={() => onPageChange(page - 1)}
								style={styles.pageButton}
							>
								<Text style={styles.pageButtonText}>Previous</Text>
							</NEButton>
						)}
						<Text style={styles.pageLabel}>Page {page}</Text>
						{hasNextPage && (
							<NEButton
								unstyled
								primitive="pressable"
								accessibilityRole="button"
								onPress={() => onPageChange(page + 1)}
								style={styles.pageButton}
							>
								<Text style={styles.pageButtonText}>Next</Text>
							</NEButton>
						)}
					</View>
				</>
			)}
		</>
	);
}

const styles = StyleSheet.create({
	list: {gap: 12},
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
	messageTitle: {color: '#0f172a', fontSize: 16, fontWeight: '700', marginTop: 4},
	messageSubtitle: {color: '#64748b', fontSize: 13, textAlign: 'center', maxWidth: 360, lineHeight: 18},
	retryButton: {marginTop: 8, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8, backgroundColor: '#0284c7'},
	retryButtonText: {color: '#ffffff', fontSize: 13, fontWeight: '700'},
	pagination: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16},
	pageButton: {paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e0f2fe'},
	pageButtonText: {color: '#0369a1', fontSize: 13, fontWeight: '700'},
	pageLabel: {color: '#475569', fontSize: 13, fontWeight: '600'},
});
