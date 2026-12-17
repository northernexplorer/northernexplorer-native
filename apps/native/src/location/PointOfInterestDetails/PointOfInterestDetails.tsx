import {useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Link, useLocalSearchParams} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {NEImageView, NESpinner} from '@northernexplorer/ui';
import {calculateHaversineDistance, getImageUrl, getUrlSafeString, openDirections} from '@northernexplorer/tools/helpers';
import {PublishStatusEnum, RejectionReasonEnum, RolesEnum} from '@northernexplorer/types';
import {Reviews} from './components/Reviews';
import {Photos} from './components/Photos';
import {AddNewPointOfInterestFavorite} from './components/AddPointOfInterestFavorite';
import {ReviewMetadataBadges} from './components/ReviewMetadataBadges';
import {styles} from '~/location/PointOfInterestDetails/styles';
import {Markdown} from '~/layout/Layout';
import {config} from '~/config';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {usePermissions} from '~/user/state/subscription';
import {Map} from '~/location/PointOfInterestDetails/components/Map';
import {NearbyDestinations} from '~/location/PointOfInterestDetails/components/NearbyDestinations';
import {useLocation} from '~/location/state/location/useLocation';
import {hasSiteDifficultyAccess} from '~/location/lib/siteDifficulty';
import {SubscriptionRequiredNotice} from '~/location/components/SubscriptionRequiredNotice';
import {getBrowserTitleFromSlug, useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';

const REJECTION_REASON_LABELS: Record<RejectionReasonEnum, string> = {
	[RejectionReasonEnum.TRESPASSING_REQUIRED]: 'Trespassing Required',
	[RejectionReasonEnum.ECOLOGICALLY_SENSITIVE]: 'Ecologically Sensitive',
	[RejectionReasonEnum.CLOSED_PERMANENTLY]: 'Closed Permanently',
	[RejectionReasonEnum.DUPLICATE]: 'Duplicate',
	[RejectionReasonEnum.OUT_OF_SCOPE]: 'Out of Scope',
};

export function PointOfInterestDetails() {
	const {id, name, reviewId, replyId} = useLocalSearchParams<{id: string; name?: string; reviewId?: string; replyId?: string}>();
	const auth = useAuthentication();
	const coords = useLocation();
	const permissions = usePermissions();
	const [selectedImageId, setSelectedImageId] = useState<string | null>(null);

	const {data, loading, refetch} = useApiFetch('location', 'PointOfInterestController', 'getById', {id});
	useBrowserTitle(data?.id === id ? data.name : undefined, getBrowserTitleFromSlug(name, 'Point of Interest'));
	const canAccessRemoteDifficulty = !!permissions?.navigation.useRemoteDifficulty;

	const distance = useMemo(() => {
		if (!coords?.lat || !data?.lon) return null;

		const userLat = typeof coords.lat === 'number' ? coords.lat : parseFloat(String(coords.lat));
		const userLon = typeof coords.lon === 'number' ? coords.lon : parseFloat(String(coords.lon));
		const siteLat = typeof data.lat === 'number' ? data.lat : parseFloat(String(data.lat));
		const siteLon = typeof data.lon === 'number' ? data.lon : parseFloat(String(data.lon));

		if (isNaN(userLat) || isNaN(userLon) || isNaN(siteLat) || isNaN(siteLon)) return null;

		const distInKm = calculateHaversineDistance(userLat, userLon, siteLat, siteLon);

		if (isNaN(distInKm)) return null;

		if (distInKm < 1) {
			return `${Math.round(distInKm * 1000)} m away`;
		}
		return `${distInKm.toFixed(1)} km away`;
	}, [coords?.lat, coords?.lon, data?.lat, data?.lon]);

	if (loading || !data) return <NESpinner />;

	// Gate access based on POI difficulty and user permissions
	const hasPermission = hasSiteDifficultyAccess(data.difficulty, canAccessRemoteDifficulty);

	const reviewCount = data.reviews?.length ?? 0;
	const photoCount = data.images?.length ?? 0;
	const rawRating = typeof data.rating === 'number' ? data.rating : parseFloat(String(data.rating));
	const averageRating = !isNaN(rawRating) && rawRating > 0 ? rawRating : 0;

	return (
		<View>
			<View style={styles.bannerContainer}>
				<Pressable
					disabled={!hasPermission}
					onPress={() => {
						if (data.image.id) {
							setSelectedImageId(data.image.id);
						}
					}}
					style={styles.bannerPressable}
					accessibilityRole="button"
					accessibilityLabel="View cover photo"
				>
					<NEImageView
						source={{
							uri: getImageUrl({
								path: data.image.url,
								size: 'large',
								cdn: config.CONTENT_DELIVERY_NETWORK,
								processed: data.image.processed,
							}),
						}}
						style={styles.banner}
						blurRadius={hasPermission ? 0 : 10}
					/>
				</Pressable>
				{hasPermission && (
					<View style={styles.mapCard}>
						<Map site={data} />
					</View>
				)}
			</View>
			{hasPermission ? (
				<View style={styles.content}>
					<View style={styles.headerRow}>
						<Text style={styles.breadcrumbs}>
							{data.country.name} › {data.region.name}
						</Text>
						<View style={styles.headerActions}>
							{!isNaN(data.lat) && !isNaN(data.lon) && (
								<TouchableOpacity
									style={styles.directionsButton}
									onPress={() => openDirections(data.lat, data.lon, data.name)}
									accessibilityRole="button"
									accessibilityLabel="Get directions"
								>
									<Ionicons name="navigate-outline" size={16} color="#059669" style={{marginRight: 4}} />
									<Text style={styles.directionsButtonText}>Directions</Text>
								</TouchableOpacity>
							)}
							{auth && (
								<Link
									href={{
										pathname: '/[country]/[region]/[name]/[id]/edit',
										params: {
											country: getUrlSafeString(data.country.name),
											region: getUrlSafeString(data.region.name),
											id: getUrlSafeString(data.id),
											name: getUrlSafeString(data.name),
										},
									}}
									asChild
								>
									<TouchableOpacity style={styles.editButton}>
										<Ionicons
											name={auth.roles?.includes(RolesEnum.Admin) ? 'create-outline' : 'bulb-outline'}
											size={16}
											color="#0088cc"
											style={{marginRight: 4}}
										/>
										<Text style={styles.editButtonText}>{auth.roles?.includes(RolesEnum.Admin) ? 'Edit' : 'Suggest Edit'}</Text>
									</TouchableOpacity>
								</Link>
							)}
							<AddNewPointOfInterestFavorite pointOfInterestId={data.id} />
						</View>
					</View>

					<Text style={styles.title}>{data.name}</Text>

					{auth?.roles?.includes(RolesEnum.Admin) && data.status === PublishStatusEnum.Rejected && (
						<View style={statusBannerStyles.rejectedContainer}>
							<Text style={statusBannerStyles.rejectedTitle}>Status: Rejected</Text>
							{data.rejectionReason && (
								<Text style={statusBannerStyles.rejectedReason}>
									Reason: {REJECTION_REASON_LABELS[data.rejectionReason] || data.rejectionReason}
								</Text>
							)}
						</View>
					)}
					{auth?.roles?.includes(RolesEnum.Admin) && data.status === PublishStatusEnum.Draft && (
						<View style={statusBannerStyles.draftContainer}>
							<Text style={statusBannerStyles.draftTitle}>Status: Draft</Text>
						</View>
					)}

					{/* 5-Star Rating Summary Row */}
					<View style={ratingStyles.ratingBadge}>
						<View style={ratingStyles.starRow}>
							{[1, 2, 3, 4, 5].map(starIndex => {
								let iconName: 'star' | 'star-half' | 'star-outline' = 'star-outline';

								if (averageRating >= starIndex) {
									iconName = 'star';
								} else if (averageRating >= starIndex - 0.5) {
									iconName = 'star-half';
								}

								const isFilled = iconName !== 'star-outline';

								return <Ionicons key={starIndex} name={iconName} size={18} color={isFilled ? '#f59e0b' : '#cbd5e1'} />;
							})}
						</View>

						{averageRating > 0 ? (
							<>
								<Text style={ratingStyles.ratingScore}>{averageRating.toFixed(1)}</Text>
								<Text style={ratingStyles.ratingCount}>
									({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
								</Text>
							</>
						) : (
							<Text style={ratingStyles.noReviewsText}>No reviews yet</Text>
						)}
					</View>

					{/* Shared System-Generated Metadata Badges & Conditions */}
					<ReviewMetadataBadges difficulty={data.difficulty} entranceCost={data.entranceCost} conditions={data.conditions} />

					{/* Restricted Metadata (Coordinates, Distance, Dates, Organization) */}
					<View style={styles.metaContainer}>
						<Text style={styles.metaLabel}>
							Coordinates: {Number(data.lat).toFixed(4)}°, {Number(data.lon).toFixed(4)}°
						</Text>
						{distance ? <Text style={styles.metaLabel}>Distance: {distance}</Text> : null}
						{data.establishedYear != null && <Text style={styles.metaLabel}>Established: {data.establishedYear}</Text>}
						<Text style={styles.metaLabel}>Organization: {data.organization.name}</Text>
					</View>

					<View style={styles.divider} />

					<Markdown content={data.description} />

					<View style={styles.divider} />

					{/* Photos Section */}
					<View style={sectionStyles.header}>
						<Ionicons name="images-outline" size={20} color="#0f172a" />
						<Text style={sectionStyles.title}>Photos ({photoCount})</Text>
					</View>
					<Photos data={data} refetch={refetch} selectedImageId={selectedImageId} setSelectedImageId={setSelectedImageId} />

					<View style={styles.divider} />

					{/* Reviews Section */}
					<View style={sectionStyles.header}>
						<Ionicons name="chatbox-ellipses-outline" size={20} color="#0f172a" />
						<Text style={sectionStyles.title}>Reviews ({reviewCount})</Text>
					</View>
					<Reviews data={data} refetch={refetch} targetReviewId={reviewId} targetReplyId={replyId} />

					<NearbyDestinations key={`${id}:${data.id}:${data.lat}:${data.lon}`} currentPoiId={id} site={data} />
				</View>
			) : (
				<View style={styles.content}>
					<Link href={auth?.username ? `/user/${auth.username}/change-subscription` : '/user/login'} asChild>
						<TouchableOpacity style={restrictedStyles.container}>
							<SubscriptionRequiredNotice theme="light" />
							<Text style={restrictedStyles.linkText}>Tap to view subscription options</Text>
						</TouchableOpacity>
					</Link>
				</View>
			)}
		</View>
	);
}

const ratingStyles = StyleSheet.create({
	ratingBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		marginTop: 4,
		marginBottom: 8,
	},
	starRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 2,
	},
	ratingScore: {
		fontSize: 14,
		fontWeight: '700',
		color: '#0f172a',
		marginLeft: 2,
	},
	ratingCount: {
		fontSize: 13,
		color: '#64748b',
	},
	noReviewsText: {
		fontSize: 13,
		color: '#94a3b8',
		marginLeft: 2,
	},
});

const sectionStyles = StyleSheet.create({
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
});

const restrictedStyles = StyleSheet.create({
	container: {
		padding: 16,
		backgroundColor: '#f8fafc',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		alignItems: 'center',
		gap: 8,
		marginVertical: 12,
	},
	linkText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#0284c7',
		marginTop: 4,
	},
});

const statusBannerStyles = StyleSheet.create({
	rejectedContainer: {
		backgroundColor: '#fee2e2',
		borderRadius: 10,
		padding: 12,
		marginTop: 8,
		borderWidth: 1,
		borderColor: '#fca5a5',
	},
	rejectedTitle: {
		color: '#991b1b',
		fontWeight: '700',
		fontSize: 14,
	},
	rejectedReason: {
		color: '#b91c1c',
		fontSize: 13,
		marginTop: 4,
	},
	draftContainer: {
		backgroundColor: '#fef3c7',
		borderRadius: 10,
		padding: 12,
		marginTop: 8,
		borderWidth: 1,
		borderColor: '#fcd34d',
	},
	draftTitle: {
		color: '#92400e',
		fontWeight: '700',
		fontSize: 14,
	},
});
