import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View} from 'react-native';
import {Link} from 'expo-router';
import {Ionicons, MaterialCommunityIcons} from '@expo/vector-icons';
import {calculateHaversineDistance, getImageUrl, getUrlSafeString, IconPicker, ImageView, Spinner} from '@northernexplorer/tools-web';
import {POINT_OF_INTEREST_LIST_ICONS, PointOfInterestListIcon, SiteDifficultyEnum} from '@northernexplorer/types';
import {config} from '~/config';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useLocation} from '~/location/state/location/useLocation';
import {DIFFICULTY_CONFIG} from '~/location/PointOfInterestDetails/components/reviewOptions';
import {alertStore} from '~/core/alertStore';
import {DifficultyLabel} from '~/location/components/DifficultyLabel';

export function FavoritePointsOfInterest() {
	const {width} = useWindowDimensions();
	const coords = useLocation();
	const {
		data: listData,
		loading: listsLoading,
		refetch: refetchLists,
	} = useApiFetch('location', 'PointOfInterestController', 'getPointOfInterestLists', {});
	const lists = listData ?? [];
	const [selectedListId, setSelectedListId] = useState<string>();
	const [isListDropdownOpen, setIsListDropdownOpen] = useState(false);
	const [isCreateListVisible, setIsCreateListVisible] = useState(false);
	const [newListName, setNewListName] = useState('');
	const [newListIcon, setNewListIcon] = useState<PointOfInterestListIcon>('bookmark-outline');
	const [editingListId, setEditingListId] = useState<string>();
	const {mutate: createListMutation, loading: isCreatingList} = useApiMutation(
		'location',
		'PointOfInterestController',
		'createPointOfInterestList',
	);
	const {mutate: updateListMutation, loading: isUpdatingList} = useApiMutation(
		'location',
		'PointOfInterestController',
		'updatePointOfInterestList',
	);
	const {mutate: deleteListMutation, loading: isDeletingList} = useApiMutation(
		'location',
		'PointOfInterestController',
		'deletePointOfInterestList',
	);
	const selectedList = lists.find(list => list.id === selectedListId) ?? lists.find(list => list.isDefault);
	const {data, loading, refetch} = useApiFetch(
		'location',
		'PointOfInterestController',
		'getPointOfInterestFavorites',
		selectedList ? {listId: selectedList.id} : null,
	);
	const {mutate: unfavoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'unmarkPointOfInterestFavorite');
	const [removingId, setRemovingId] = useState<string | null>(null);

	const isTwoColumns = width >= 640;

	useEffect(() => {
		if (selectedListId && !lists.some(list => list.id === selectedListId)) {
			setSelectedListId(undefined);
		}
	}, [lists, selectedListId]);

	const handleSaveList = async () => {
		const name = newListName.trim();
		if (!name) return;

		const list = editingListId
			? await updateListMutation({id: editingListId, name, icon: newListIcon})
			: await createListMutation({name, icon: newListIcon});
		if (!list) return;

		setNewListName('');
		setNewListIcon('bookmark-outline');
		setEditingListId(undefined);
		setIsCreateListVisible(false);
		await refetchLists();
		if (!editingListId) setSelectedListId(list.id);
	};

	const openCreateList = () => {
		setNewListName('');
		setNewListIcon('bookmark-outline');
		setEditingListId(undefined);
		setIsListDropdownOpen(false);
		setIsCreateListVisible(true);
	};

	const openEditList = () => {
		if (!selectedList) return;
		setNewListName(selectedList.name);
		setNewListIcon(selectedList.icon);
		setEditingListId(selectedList.id);
		setIsListDropdownOpen(false);
		setIsCreateListVisible(true);
	};

	const confirmDeleteList = () => {
		if (!selectedList || selectedList.isDefault) return;

		alertStore.showAlert({
			title: 'Delete list?',
			message: `Your list “${selectedList.name}” will be permanently deleted.`,
			type: 'warning',
			buttons: [
				{text: 'Cancel', style: 'cancel'},
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						const response = await deleteListMutation({id: selectedList.id});
						if (!response?.success) return;
						setIsCreateListVisible(false);
						setSelectedListId(undefined);
						await refetchLists();
					},
				},
			],
		});
	};

	const listSelector = (
		<View style={listStyles.selectorContainer}>
			<View style={listStyles.selectorRow}>
				<Pressable
					style={({pressed}) => [listStyles.selectedListTab, pressed && listStyles.selectedListTabPressed]}
					onPress={() => setIsListDropdownOpen(open => !open)}
					accessibilityRole="button"
					accessibilityLabel={`Select list, current list ${selectedList?.name ?? 'none'}`}
					accessibilityState={{expanded: isListDropdownOpen}}
				>
					{selectedList && <Ionicons name={selectedList.icon} size={16} color={selectedList.isDefault ? '#b45309' : '#475569'} />}
					<Text style={listStyles.selectedListText} numberOfLines={1}>
						{selectedList?.name ?? 'Select a list'}
					</Text>
					<Ionicons name={isListDropdownOpen ? 'chevron-up' : 'chevron-down'} size={16} color="#475569" />
				</Pressable>
				<Pressable
					style={({pressed}) => [listStyles.createButton, pressed && listStyles.createButtonPressed]}
					onPress={openCreateList}
					accessibilityRole="button"
					accessibilityLabel="Create a list"
				>
					<Ionicons name="add" size={18} color="#ffffff" />
				</Pressable>
				{selectedList && (
					<Pressable
						style={({pressed}) => [listStyles.editButton, pressed && listStyles.createButtonPressed]}
						onPress={openEditList}
						accessibilityRole="button"
						accessibilityLabel={`Edit ${selectedList.name}`}
					>
						<Ionicons name="pencil" size={16} color="#475569" />
					</Pressable>
				)}
			</View>
			{isListDropdownOpen && (
				<ScrollView style={listStyles.listDropdown} keyboardShouldPersistTaps="handled">
					{lists.map(list => {
						const isSelected = selectedList?.id === list.id;
						return (
							<Pressable
								key={list.id}
								style={({pressed}) => [
									listStyles.listOption,
									isSelected && listStyles.listOptionSelected,
									pressed && listStyles.listOptionPressed,
								]}
								onPress={() => {
									setSelectedListId(list.id);
									setIsListDropdownOpen(false);
								}}
								accessibilityRole="button"
								accessibilityState={{selected: isSelected}}
							>
								<Ionicons name={list.icon} size={16} color={isSelected ? '#0369a1' : '#64748b'} />
								<Text style={[listStyles.listOptionText, isSelected && listStyles.listOptionTextSelected]} numberOfLines={1}>
									{list.name}
								</Text>
								{isSelected && <Ionicons name="checkmark" size={17} color="#0284c7" />}
							</Pressable>
						);
					})}
				</ScrollView>
			)}
		</View>
	);

	const createListModal = (
		<Modal visible={isCreateListVisible} transparent animationType="fade" onRequestClose={() => setIsCreateListVisible(false)}>
			<View style={listStyles.modalOverlay}>
				<View style={listStyles.modalContent}>
					<Text style={listStyles.modalTitle}>{editingListId ? 'Edit list' : 'Create a list'}</Text>
					<TextInput
						value={newListName}
						onChangeText={setNewListName}
						placeholder="List name"
						maxLength={100}
						style={listStyles.listNameInput}
						autoFocus
					/>
					<IconPicker icons={POINT_OF_INTEREST_LIST_ICONS} value={newListIcon} onChange={setNewListIcon} />
					<View style={listStyles.modalActions}>
						{editingListId && selectedList && !selectedList.isDefault && (
							<Pressable onPress={confirmDeleteList} disabled={isDeletingList} style={listStyles.deleteButton}>
								<Text style={listStyles.deleteButtonText}>{isDeletingList ? 'Deleting…' : 'Delete'}</Text>
							</Pressable>
						)}
						<Pressable onPress={() => setIsCreateListVisible(false)} style={listStyles.cancelButton}>
							<Text style={listStyles.cancelButtonText}>Cancel</Text>
						</Pressable>
						<Pressable
							onPress={handleSaveList}
							disabled={isCreatingList || isUpdatingList || !newListName.trim()}
							style={[
								listStyles.saveButton,
								(isCreatingList || isUpdatingList || !newListName.trim()) && listStyles.saveButtonDisabled,
							]}
						>
							<Text style={listStyles.saveButtonText}>
								{isCreatingList ? 'Creating…' : isUpdatingList ? 'Saving…' : editingListId ? 'Save' : 'Create'}
							</Text>
						</Pressable>
					</View>
				</View>
			</View>
		</Modal>
	);

	const handleRemoveFavorite = (poiId: string, poiName: string) => {
		alertStore.showAlert({
			type: 'warning',
			title: `Remove from ${selectedList?.name ?? 'list'}`,
			message: `Remove "${poiName}" from this list?`,
			buttons: [
				{
					text: 'Remove',
					style: 'destructive',
					onPress: async () => {
						setRemovingId(poiId);
						try {
							await unfavoriteMutation({id: poiId, listId: selectedList?.id});
							await refetch();
						} catch {
							alertStore.showAlert({
								type: 'error',
								title: 'Error',
								message: 'Failed to remove favorite. Please try again.',
							});
						} finally {
							setRemovingId(null);
						}
					},
				},
				{
					text: 'Cancel',
					style: 'cancel',
				},
			],
		});
	};

	const calculateDistance = (lat: number | string, lon: number | string) => {
		if (!coords) return null;
		if (!coords.lat || !coords.lon) return null;
		const userLat = Number(coords.lat);
		const userLon = Number(coords.lon);
		const siteLat = Number(lat);
		const siteLon = Number(lon);

		if (isNaN(userLat) || isNaN(userLon) || isNaN(siteLat) || isNaN(siteLon)) {
			return null;
		}

		const distInKm = calculateHaversineDistance(userLat, userLon, siteLat, siteLon);
		if (isNaN(distInKm)) return null;

		if (distInKm < 1) {
			return `${Math.round(distInKm * 1000)} m away`;
		}
		return `${distInKm.toFixed(1)} km away`;
	};

	if (listsLoading || loading) {
		return (
			<View style={styles.loadingContainer}>
				<Spinner />
			</View>
		);
	}

	const favorites = data ?? [];

	if (favorites.length === 0) {
		return (
			<>
				{listSelector}
				<View style={styles.emptyContainer}>
					<View style={styles.emptyIconCircle}>
						<Ionicons name={selectedList?.isDefault ? 'heart-outline' : 'list-outline'} size={38} color="#0284c7" />
					</View>
					<Text style={styles.emptyTitle}>No Destinations in {selectedList?.name ?? 'this list'} Yet</Text>
					<Text style={styles.emptySubtitle}>Save destinations to this list to keep them handy for your next adventure.</Text>
					<Link href="/destinations" asChild>
						<Pressable style={({pressed}) => [styles.exploreButton, pressed && styles.exploreButtonPressed]}>
							<Ionicons name="compass-outline" size={18} color="#ffffff" style={styles.buttonIcon} />
							<Text style={styles.exploreButtonText}>Explore Destinations</Text>
						</Pressable>
					</Link>
				</View>
				{createListModal}
			</>
		);
	}

	return (
		<>
			{listSelector}
			<View style={styles.container}>
				{/* Header info bar */}
				<View style={styles.headerRow}>
					<View>
						<Text style={styles.sectionTitle}>{selectedList?.name ?? 'Saved Destinations'}</Text>
						<Text style={styles.sectionSubtitle}>Places you saved to visit and explore</Text>
					</View>
					<View style={styles.countBadge}>
						<Ionicons name="star" size={13} color="#b45309" />
						<Text style={styles.countBadgeText}>
							{favorites.length} {favorites.length === 1 ? 'place' : 'places'}
						</Text>
					</View>
				</View>

				{/* Cards list / grid */}
				<View style={[styles.grid, isTwoColumns && styles.gridTwoColumns]}>
					{favorites.map(favorite => {
						const poi = favorite.pointOfInterest;
						const countryName = poi.country;
						const regionName = poi.region;
						const difficultyInfo = poi.difficulty ? DIFFICULTY_CONFIG[poi.difficulty as SiteDifficultyEnum] : null;
						const distanceText = calculateDistance(poi.lat, poi.lon);
						const rawRating = poi.rating ? (typeof poi.rating === 'number' ? poi.rating : parseFloat(String(poi.rating))) : 0;
						const averageRating = !isNaN(rawRating) && rawRating > 0 ? rawRating : 0;
						const isCurrentlyRemoving = removingId === poi.id;

						return (
							<View key={favorite.id} style={[styles.cardWrapper, isTwoColumns && styles.cardWrapperTwoColumns]}>
								<Link
									href={{
										pathname: '/[country]/[region]/[name]/[id]',
										params: {
											country: getUrlSafeString(countryName),
											region: getUrlSafeString(regionName),
											id: getUrlSafeString(poi.id),
											name: getUrlSafeString(poi.name),
										},
									}}
									asChild
								>
									<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]}>
										{/* Card Image Cover */}
										<View style={styles.imageContainer}>
											<ImageView
												source={{
													uri: getImageUrl({
														path: favorite.image.url,
														cdn: config.CONTENT_DELIVERY_NETWORK,
														processed: favorite.image.processed,
														size: 'thumbnail',
													}),
												}}
												style={styles.cardImage}
											/>

											{/* Difficulty Badge */}
											{difficultyInfo && (
												<View
													style={[
														styles.difficultyBadge,
														{
															backgroundColor: difficultyInfo.bgColor,
															borderColor: difficultyInfo.borderColor,
														},
													]}
												>
													<DifficultyLabel
														difficulty={poi.difficulty as SiteDifficultyEnum}
														iconSize={12}
														textStyle={styles.difficultyText}
													/>
												</View>
											)}

											{/* Rating Badge */}
											{averageRating > 0 && (
												<View style={styles.ratingBadge}>
													<Ionicons name="star" size={12} color="#f59e0b" />
													<Text style={styles.ratingText}>{averageRating.toFixed(1)}</Text>
												</View>
											)}

											{/* Unfavorite Button */}
											<Pressable
												onPress={e => {
													e.stopPropagation();
													handleRemoveFavorite(poi.id, poi.name);
												}}
												style={({pressed}) => [styles.favoriteActionButton, pressed && styles.favoriteActionButtonPressed]}
												hitSlop={8}
												accessibilityRole="button"
												accessibilityLabel={`Remove ${poi.name} from ${selectedList?.name ?? 'this list'}`}
											>
												{isCurrentlyRemoving ? (
													<ActivityIndicator size="small" color="#ef4444" />
												) : (
													<Ionicons name="star" size={18} color="#f59e0b" />
												)}
											</Pressable>
										</View>

										{/* Card Content */}
										<View style={styles.cardContent}>
											{/* Location row */}
											<View style={styles.locationRow}>
												<MaterialCommunityIcons name="map-marker" size={14} color="#0284c7" />
												<Text style={styles.locationText} numberOfLines={1}>
													{regionName ? `${regionName}, ` : ''}
													{countryName}
												</Text>
											</View>

											{/* Title */}
											<Text style={styles.cardTitle} numberOfLines={1}>
												{poi.name}
											</Text>

											{/* Distance tag if available */}
											{distanceText && (
												<View style={styles.distanceRow}>
													<MaterialCommunityIcons name="navigation-variant-outline" size={12} color="#0369a1" />
													<Text style={styles.distanceText}>{distanceText}</Text>
												</View>
											)}

											{/* Description snippet */}
											{poi.description ? (
												<Text style={styles.cardDescription} numberOfLines={2}>
													{poi.description}
												</Text>
											) : null}

											{/* Card Footer */}
											<View style={styles.cardFooter}>
												<Text style={styles.viewDetailsText}>View Destination</Text>
												<Ionicons name="arrow-forward" size={14} color="#0284c7" />
											</View>
										</View>
									</Pressable>
								</Link>
							</View>
						);
					})}
				</View>
			</View>
			{createListModal}
		</>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		paddingVertical: 8,
	},
	loadingContainer: {
		paddingVertical: 50,
		alignItems: 'center',
		justifyContent: 'center',
	},
	headerRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 18,
		paddingBottom: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#f1f5f9',
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#0f172a',
		marginBottom: 2,
	},
	sectionSubtitle: {
		fontSize: 13,
		color: '#64748b',
	},
	countBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 5,
		backgroundColor: '#fffbeb',
		paddingHorizontal: 10,
		paddingVertical: 5,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: '#fde68a',
	},
	countBadgeText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#92400e',
	},
	emptyContainer: {
		backgroundColor: '#ffffff',
		borderRadius: 16,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		paddingHorizontal: 24,
		paddingVertical: 40,
		alignItems: 'center',
		justifyContent: 'center',
		marginVertical: 12,
		shadowColor: '#000000',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.04,
		shadowRadius: 6,
		elevation: 2,
	},
	emptyIconCircle: {
		width: 72,
		height: 72,
		borderRadius: 36,
		backgroundColor: '#f0f9ff',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 16,
		borderWidth: 1,
		borderColor: '#bae6fd',
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#0f172a',
		marginBottom: 8,
		textAlign: 'center',
	},
	emptySubtitle: {
		fontSize: 14,
		color: '#64748b',
		textAlign: 'center',
		lineHeight: 21,
		maxWidth: 420,
		marginBottom: 24,
	},
	exploreButton: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#0284c7',
		paddingVertical: 12,
		paddingHorizontal: 22,
		borderRadius: 10,
		shadowColor: '#0284c7',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 3,
	},
	exploreButtonPressed: {
		opacity: 0.85,
		transform: [{scale: 0.98}],
	},
	buttonIcon: {
		marginRight: 8,
	},
	exploreButtonText: {
		color: '#ffffff',
		fontSize: 15,
		fontWeight: '600',
	},
	grid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 16,
	},
	gridTwoColumns: {
		justifyContent: 'flex-start',
	},
	cardWrapper: {
		width: '100%',
	},
	cardWrapperTwoColumns: {
		width: 'calc(50% - 8px)' as unknown as number,
	},
	card: {
		backgroundColor: '#ffffff',
		borderRadius: 14,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		overflow: 'hidden',
		shadowColor: '#000000',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.05,
		shadowRadius: 6,
		elevation: 2,
	},
	cardPressed: {
		opacity: 0.92,
		transform: [{scale: 0.99}],
	},
	imageContainer: {
		position: 'relative',
		width: '100%',
		height: 170,
		backgroundColor: '#f1f5f9',
	},
	cardImage: {
		width: '100%',
		height: '100%',
	},
	difficultyBadge: {
		position: 'absolute',
		top: 10,
		left: 10,
		paddingHorizontal: 8,
		paddingVertical: 3,
		borderRadius: 6,
		borderWidth: 1,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		zIndex: 2,
	},
	difficultyText: {
		fontSize: 11,
		fontWeight: '700',
		letterSpacing: 0.3,
	},
	ratingBadge: {
		position: 'absolute',
		bottom: 10,
		left: 10,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: 'rgba(15, 23, 42, 0.82)',
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 6,
		zIndex: 2,
	},
	ratingText: {
		color: '#ffffff',
		fontSize: 12,
		fontWeight: '700',
	},
	favoriteActionButton: {
		position: 'absolute',
		top: 10,
		right: 10,
		width: 34,
		height: 34,
		borderRadius: 17,
		backgroundColor: '#ffffff',
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 3,
		shadowColor: '#000000',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.15,
		shadowRadius: 4,
		elevation: 3,
	},
	favoriteActionButtonPressed: {
		transform: [{scale: 0.9}],
		backgroundColor: '#fef3c7',
	},
	cardContent: {
		padding: 14,
		gap: 6,
	},
	locationRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
	},
	locationText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#0284c7',
		flex: 1,
	},
	cardTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#0f172a',
		lineHeight: 22,
	},
	distanceRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
	},
	distanceText: {
		fontSize: 12,
		color: '#0369a1',
		fontWeight: '500',
	},
	cardDescription: {
		fontSize: 13,
		color: '#64748b',
		lineHeight: 18,
		marginTop: 2,
	},
	cardFooter: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginTop: 8,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopColor: '#f1f5f9',
	},
	viewDetailsText: {
		fontSize: 13,
		fontWeight: '600',
		color: '#0284c7',
	},
});

const listStyles = StyleSheet.create({
	selectorContainer: {
		position: 'relative',
		zIndex: 10,
		marginBottom: 16,
	},
	selectorRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	selectedListTab: {
		flex: 1,
		minWidth: 0,
		minHeight: 42,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingHorizontal: 4,
		borderBottomWidth: 2,
		borderBottomColor: '#0284c7',
	},
	selectedListTabPressed: {
		opacity: 0.7,
	},
	selectedListText: {
		flex: 1,
		minWidth: 0,
		color: '#0f172a',
		fontWeight: '700',
		fontSize: 15,
	},
	listDropdown: {
		position: 'absolute',
		top: 46,
		left: 0,
		right: 44,
		maxHeight: 240,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		borderRadius: 10,
		backgroundColor: '#ffffff',
		zIndex: 20,
		elevation: 8,
		shadowColor: '#0f172a',
		shadowOffset: {width: 0, height: 4},
		shadowOpacity: 0.15,
		shadowRadius: 8,
	},
	listOption: {
		minHeight: 44,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingHorizontal: 12,
		paddingVertical: 8,
	},
	listOptionSelected: {
		backgroundColor: '#f0f9ff',
	},
	listOptionPressed: {
		backgroundColor: '#f1f5f9',
	},
	listOptionText: {
		flex: 1,
		minWidth: 0,
		color: '#334155',
		fontSize: 14,
	},
	listOptionTextSelected: {
		color: '#0369a1',
		fontWeight: '600',
	},
	createButton: {
		width: 36,
		height: 36,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 18,
		backgroundColor: '#0284c7',
	},
	createButtonPressed: {
		opacity: 0.75,
	},
	editButton: {
		width: 36,
		height: 36,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 18,
		backgroundColor: '#f1f5f9',
	},
	modalOverlay: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		padding: 24,
		backgroundColor: 'rgba(15, 23, 42, 0.45)',
	},
	modalContent: {
		width: '100%',
		maxWidth: 440,
		padding: 20,
		borderRadius: 16,
		backgroundColor: '#ffffff',
	},
	modalTitle: {
		marginBottom: 14,
		fontSize: 18,
		fontWeight: '700',
		color: '#0f172a',
	},
	listNameInput: {
		paddingHorizontal: 12,
		paddingVertical: 10,
		borderWidth: 1,
		borderColor: '#cbd5e1',
		borderRadius: 8,
		fontSize: 16,
		color: '#0f172a',
		marginBottom: 14,
	},
	modalActions: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'flex-end',
		gap: 10,
		marginTop: 16,
	},
	deleteButton: {
		marginRight: 'auto',
		paddingHorizontal: 10,
		paddingVertical: 10,
	},
	deleteButtonText: {
		color: '#dc2626',
		fontWeight: '600',
	},
	cancelButton: {
		paddingHorizontal: 14,
		paddingVertical: 10,
	},
	cancelButtonText: {
		color: '#475569',
		fontWeight: '600',
	},
	saveButton: {
		paddingHorizontal: 16,
		paddingVertical: 10,
		borderRadius: 8,
		backgroundColor: '#0284c7',
	},
	saveButtonDisabled: {
		backgroundColor: '#94a3b8',
	},
	saveButtonText: {
		color: '#ffffff',
		fontWeight: '700',
	},
});
