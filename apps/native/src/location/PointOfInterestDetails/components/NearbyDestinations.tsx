import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {PointOfInterestType} from '@northernexplorer/types';
import {Spinner} from '@northernexplorer/tools-web';
import {PointOfInterestPreviewWidget} from '~/layout/Home/components/PointOfInterestPreviewWidget';
import {useApiFetch} from '~/core/useApiFetch';

type Props = {
	currentPoiId: string;
	site: PointOfInterestType;
};

export function NearbyDestinations({currentPoiId, site}: Props) {
	const lat = typeof site.lat === 'number' ? site.lat : Number.parseFloat(String(site.lat));
	const lon = typeof site.lon === 'number' ? site.lon : Number.parseFloat(String(site.lon));
	const hasValidCoordinates = Number.isFinite(lat) && Number.isFinite(lon);
	const isCurrentPoi = site.id === currentPoiId;
	const params = isCurrentPoi && hasValidCoordinates ? {lat, lon, limit: 4} : null;
	const {data, loading} = useApiFetch('location', 'PointOfInterestController', 'getNearby', params);
	const recommendations = data?.filter(destination => destination.id !== site.id).slice(0, 3) ?? [];

	if (!isCurrentPoi) return null;

	return (
		<View style={styles.container}>
			<View style={styles.header}>
				<Ionicons name="compass-outline" size={20} color="#0f172a" />
				<Text style={styles.title}>Nearby Destinations</Text>
			</View>
			{loading ? (
				<View style={styles.loading}>
					<Spinner />
				</View>
			) : recommendations.length > 0 ? (
				<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
					{recommendations.map(destination => (
						<PointOfInterestPreviewWidget
							key={destination.id}
							name={destination.name}
							description={destination.description}
							image={destination.image}
							country={destination.country.name}
							region={destination.region.name}
							id={destination.id}
							latitude={destination.lat}
							longitude={destination.lon}
							difficulty={destination.difficulty}
							rating={destination.rating}
							reviews={destination.reviews}
							distanceOrigin={{lat, lon}}
							theme="light"
						/>
					))}
				</ScrollView>
			) : (
				<Text style={styles.emptyText}>No nearby destinations found.</Text>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		marginTop: 16,
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 12,
	},
	title: {
		fontSize: 18,
		fontWeight: '700',
		color: '#0f172a',
	},
	list: {
		flexDirection: 'row',
		gap: 12,
	},
	loading: {
		paddingVertical: 24,
		alignItems: 'center',
	},
	emptyText: {
		color: '#64748b',
		fontSize: 14,
		paddingVertical: 12,
	},
});
