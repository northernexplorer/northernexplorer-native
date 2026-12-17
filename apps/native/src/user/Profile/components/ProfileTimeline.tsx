import {StyleSheet, Text, View} from 'react-native';
import {Link, useLocalSearchParams} from 'expo-router';
import {useMemo, useState} from 'react';
import {NEButton, NEImageView, NESpinner} from '@northernexplorer/ui';
import {formatDate, getImageUrl, getUrlSafeString} from '@northernexplorer/tools';
import {Ionicons} from '@expo/vector-icons';
import {Pagination} from '~/core/Pagination';
import {useApiFetch} from '~/core/useApiFetch';
import {config} from '~/config';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {PhotoPreviewModal} from '~/location/PointOfInterestDetails/components/PhotoPreviewModal';

type Props = {
	username: string;
};

const limit = 20;

export function ProfileTimeline({username}: Props) {
	const auth = useAuthentication();
	const params = useLocalSearchParams<{page?: string}>();
	const page = params.page ? parseInt(params.page, 10) : 1;
	const offset = (page - 1) * limit;

	const {data: events, loading} = useApiFetch('user', 'UserController', 'getTimeline', {
		username,
		limit,
		offset,
	});

	const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

	const imageEvents = useMemo(() => {
		if (!events) return [];
		return events.filter(e => Boolean(e.image));
	}, [events]);

	const timelineGroups = useMemo(() => {
		if (!events) return [];

		const groups: {
			date: string;
			formattedDate: string;
			poiId?: string;
			poiEvents: typeof events;
			imageEvents: typeof events;
		}[] = [];

		for (const item of events) {
			const formattedDate = formatDate(item.date);
			const poiId = item.pointOfInterest?.id ?? item.image?.pointOfInterest?.id;

			const existingGroup = poiId ? groups.find(group => group.formattedDate === formattedDate && group.poiId === poiId) : null;

			if (existingGroup) {
				if (item.pointOfInterest) {
					existingGroup.poiEvents.push(item);
				}
				if (item.image) {
					existingGroup.imageEvents.push(item);
				}
			} else {
				groups.push({
					date: typeof item.date === 'string' ? item.date : new Date(item.date).toISOString(),
					formattedDate,
					poiId,
					poiEvents: item.pointOfInterest ? [item] : [],
					imageEvents: item.image ? [item] : [],
				});
			}
		}

		return groups;
	}, [events]);

	if (loading || !events) return <NESpinner />;

	if (events.length === 0) {
		return (
			<View style={styles.container}>
				<View style={styles.emptyContainer}>
					<Ionicons name="time-outline" size={48} color="#94a3b8" />
					<Text style={styles.emptyText}>No timeline activity yet.</Text>
				</View>
				{page > 1 && <Pagination limit={limit} itemCount={0} />}
			</View>
		);
	}

	const selectedImageId = selectedImageIndex !== null ? imageEvents[selectedImageIndex]?.image?.id : null;

	return (
		<View style={styles.container}>
			<View style={styles.timelineList}>
				{timelineGroups.map((group, index) => {
					return (
						<View
							key={`${group.date}-${group.poiId ?? index}-${index}`}
							style={[styles.timelineRow, index === timelineGroups.length - 1 && styles.lastTimelineRow]}
						>
							{index < timelineGroups.length - 1 && <View style={styles.timelineLine} />}
							<View style={styles.timelineMarker}>
								<Ionicons name={group.poiEvents.length > 0 ? 'location-outline' : 'camera-outline'} size={17} color="#0284c7" />
							</View>
							<View style={styles.activityCard}>
								<View style={styles.activityHeader}>
									<Text style={styles.dateText}>{group.formattedDate}</Text>
								</View>
								<View style={styles.eventsContent}>
									{group.poiEvents.map((item, poiIdx) => {
										if (!item.pointOfInterest) return null;
										return (
											<View key={`poi-${item.pointOfInterest.id}-${poiIdx}`} style={styles.eventBody}>
												<View style={styles.eventHeader}>
													<Ionicons name="location-sharp" size={16} color="#0284c7" />
													<Text style={styles.eventTypeLabel}>Visited</Text>
												</View>
												<Link
													href={{
														pathname: '/[country]/[region]/[name]/[id]',
														params: {
															country: getUrlSafeString(item.pointOfInterest.country.name),
															region: getUrlSafeString(item.pointOfInterest.region.name),
															name: getUrlSafeString(item.pointOfInterest.name),
															id: item.pointOfInterest.id,
														},
													}}
													style={styles.poiLink}
												>
													<Text style={styles.poiTitle}>{item.pointOfInterest.name}</Text>
												</Link>
											</View>
										);
									})}

									{group.imageEvents.length > 0 && (
										<View style={styles.eventBody}>
											<View style={styles.eventHeader}>
												<Ionicons name="camera-sharp" size={16} color="#059669" />
												<Text style={styles.eventTypeLabel}>
													{group.imageEvents.length > 1 ? `${group.imageEvents.length} Photo Uploads` : 'Photo Upload'}
												</Text>
											</View>

											<View style={styles.photosContainer}>
												{group.imageEvents.map(item => {
													if (!item.image) return null;
													return (
														<View key={item.image.id} style={styles.photoContainer}>
															<NEButton
																unstyled
																primitive="pressable"
																accessibilityRole="button"
																accessibilityLabel={`View photo from ${group.formattedDate}`}
																onPress={() => {
																	const imgIdx = imageEvents.findIndex(
																		imgEvent => imgEvent.image?.id === item.image?.id,
																	);
																	setSelectedImageIndex(imgIdx);
																}}
															>
																<NEImageView
																	source={{
																		uri: getImageUrl({
																			path: item.image.url,
																			size: 'thumbnail',
																			processed: item.image.processed,
																			cdn: config.CONTENT_DELIVERY_NETWORK,
																		}),
																	}}
																	style={styles.timelineImage}
																	resizeMode="cover"
																/>
															</NEButton>

															<View style={styles.likesRow}>
																<Ionicons name="heart" size={15} color="#ef4444" />
																<Text style={styles.likesCount}>{item.image.likes}</Text>
															</View>
														</View>
													);
												})}
											</View>
										</View>
									)}
								</View>
							</View>
						</View>
					);
				})}
			</View>

			<Pagination limit={limit} itemCount={events.length} />

			{selectedImageId && selectedImageIndex !== null && (
				<PhotoPreviewModal
					selectedImageId={selectedImageId}
					selectedIndex={selectedImageIndex}
					totalImages={imageEvents.length}
					currentUserId={auth?.userId}
					onClose={() => setSelectedImageIndex(null)}
					onPrevious={() => setSelectedImageIndex(prev => (prev !== null && prev > 0 ? prev - 1 : prev))}
					onNext={() => setSelectedImageIndex(prev => (prev !== null && prev < imageEvents.length - 1 ? prev + 1 : prev))}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	timelineList: {
		paddingVertical: 12,
	},
	timelineRow: {
		position: 'relative',
		paddingLeft: 46,
		paddingBottom: 16,
	},
	lastTimelineRow: {
		paddingBottom: 0,
	},
	timelineLine: {
		position: 'absolute',
		left: 15,
		top: 16,
		bottom: -16,
		width: 2,
		backgroundColor: '#cbdfea',
	},
	timelineMarker: {
		position: 'absolute',
		left: 0,
		top: 0,
		width: 32,
		height: 32,
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 2,
		borderColor: '#ffffff',
		borderRadius: 16,
		backgroundColor: '#e0f2fe',
	},
	activityCard: {
		minWidth: 0,
		gap: 14,
		padding: 16,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		borderRadius: 14,
		backgroundColor: '#ffffff',
	},
	activityHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingBottom: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#f1f5f9',
	},
	dateText: {
		fontSize: 14,
		fontWeight: '700',
		color: '#334155',
	},
	eventsContent: {
		gap: 16,
	},
	eventBody: {
		gap: 6,
	},
	eventHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
	},
	eventTypeLabel: {
		fontSize: 12,
		fontWeight: '600',
		color: '#64748b',
	},
	poiLink: {
		alignSelf: 'flex-start',
	},
	poiTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#0f172a',
		lineHeight: 23,
	},
	photosContainer: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 10,
		marginTop: 2,
	},
	photoContainer: {
		width: 160,
		maxWidth: '100%',
	},
	timelineImage: {
		width: '100%',
		height: 120,
		borderRadius: 10,
	},
	likesRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		marginTop: 6,
	},
	likesCount: {
		fontSize: 13,
		fontWeight: '600',
		color: '#64748b',
	},
	emptyContainer: {
		marginTop: 12,
		padding: 32,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		borderRadius: 14,
		backgroundColor: '#ffffff',
	},
	emptyText: {
		fontSize: 15,
		color: '#64748b',
		fontWeight: '500',
	},
});
