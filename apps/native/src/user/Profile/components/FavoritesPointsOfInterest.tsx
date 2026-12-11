import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {Link} from 'expo-router';
import {Ionicons, MaterialCommunityIcons} from '@expo/vector-icons';
import {calculateHaversineDistance, getImageUrl, getUrlSafeString, IconPicker, ImageView, Spinner} from '@northernexplorer/tools-web';
import {POINT_OF_INTEREST_LIST_ICONS, PointOfInterestListIcon, PointOfInterestListType, SiteDifficultyEnum} from '@northernexplorer/types';
import {config} from '~/config';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useLocation} from '~/location/state/location/useLocation';
import {DIFFICULTY_CONFIG} from '~/location/PointOfInterestDetails/components/reviewOptions';
import {alertStore} from '~/core/alertStore';
import {formStore} from '~/core/formStore';
import {DifficultyLabel} from '~/location/components/DifficultyLabel';
import {ProfileSection} from '~/user/Profile/components/ProfileSection';

export function FavoritePointsOfInterest() {
	const coords = useLocation();
	const {
		data: listData,
		loading: listsLoading,
		refetch: refetchLists,
	} = useApiFetch('location', 'PointOfInterestController', 'getPointOfInterestLists', {});
	const lists = listData ?? [];
	const [selectedListId, setSelectedListId] = useState<string>();
	const [isListDropdownOpen, setIsListDropdownOpen] = useState(false);
	const selectedList = lists.find(list => list.id === selectedListId) ?? lists.find(list => list.isDefault);
	const {data, loading, refetch} = useApiFetch(
		'location',
		'PointOfInterestController',
		'getPointOfInterestFavorites',
		selectedList ? {listId: selectedList.id} : null,
	);
	const {mutate: unfavoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'unmarkPointOfInterestFavorite');
	const [removingId, setRemovingId] = useState<string | null>(null);

	useEffect(() => {
		if (selectedListId && !lists.some(list => list.id === selectedListId)) {
			setSelectedListId(undefined);
		}
	}, [lists, selectedListId]);

	const handleListSaved = async (list: PointOfInterestListType, isNew: boolean) => {
		await refetchLists();
		if (isNew) setSelectedListId(list.id);
	};

	const handleListDeleted = async () => {
		setSelectedListId(undefined);
		await refetchLists();
	};

	const openCreateList = () => {
		setIsListDropdownOpen(false);
		formStore.showForm(() => <PointOfInterestListForm onSaved={handleListSaved} onDeleted={handleListDeleted} />);
	};

	const openEditList = () => {
		if (!selectedList) return;
		const list = selectedList;
		setIsListDropdownOpen(false);
		formStore.showForm(() => <PointOfInterestListForm list={list} onSaved={handleListSaved} onDeleted={handleListDeleted} />);
	};

	const listSelector = (
		<View style={listStyles.selectorContainer}>
			<Text style={listStyles.selectorLabel}>FAVORITE LIST</Text>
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
					accessibilityLabel="Create a new list"
				>
					<Ionicons name="add" size={17} color="#ffffff" />
					<Text style={listStyles.createButtonText}>New list</Text>
				</Pressable>
				{selectedList && (
					<Pressable
						style={({pressed}) => [listStyles.editButton, pressed && listStyles.createButtonPressed]}
						onPress={openEditList}
						accessibilityRole="button"
						accessibilityLabel={`Edit ${selectedList.name}`}
					>
						<Ionicons name="pencil" size={16} color="#475569" />
						<Text style={listStyles.editButtonText}>Edit</Text>
					</Pressable>
				)}
			</View>
			{isListDropdownOpen && (
				<View style={listStyles.listDropdown}>
					<Text style={listStyles.dropdownTitle}>Choose a list</Text>
					<ScrollView style={listStyles.listOptions} keyboardShouldPersistTaps="handled">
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
									{isSelected && <Ionicons name="checkmark-circle" size={18} color="#0284c7" />}
								</Pressable>
							);
						})}
					</ScrollView>
				</View>
			)}
		</View>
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
				<ProfileSection
					title="Saved places"
					description="Destinations you have saved to your lists."
					headerAccessory={
						<View style={styles.countBadge}>
							<Text style={styles.countBadgeText}>0 places</Text>
						</View>
					}
				>
					<View style={styles.emptyContainer}>
						<View style={styles.emptyIconCircle}>
							<Ionicons name={selectedList?.isDefault ? 'heart-outline' : 'list-outline'} size={30} color="#0284c7" />
						</View>
						<Text style={styles.emptyTitle}>Nothing saved to this list yet</Text>
						<Text style={styles.emptySubtitle}>Save destinations to this list to keep them handy for your next adventure.</Text>
						<Link href="/destinations" asChild>
							<Pressable style={({pressed}) => [styles.exploreButton, pressed && styles.exploreButtonPressed]}>
								<Ionicons name="compass-outline" size={17} color="#ffffff" />
								<Text style={styles.exploreButtonText}>Explore Destinations</Text>
							</Pressable>
						</Link>
					</View>
				</ProfileSection>
			</>
		);
	}

	return (
		<>
			{listSelector}
			<ProfileSection
				title="Saved places"
				description={selectedList ? `Destinations saved to ${selectedList.name}.` : 'Destinations you have saved.'}
				headerAccessory={
					<View style={styles.countBadge}>
						<Ionicons name="star" size={13} color="#b45309" />
						<Text style={styles.countBadgeText}>
							{favorites.length} {favorites.length === 1 ? 'place' : 'places'}
						</Text>
					</View>
				}
			>
				{favorites.map((favorite, index) => {
					const poi = favorite.pointOfInterest;
					const countryName = poi.country;
					const regionName = poi.region;
					const locationName = [regionName, countryName].filter(Boolean).join(', ');
					const description = poi.description.trim();
					const difficultyInfo = poi.difficulty ? DIFFICULTY_CONFIG[poi.difficulty as SiteDifficultyEnum] : null;
					const distanceText = calculateDistance(poi.lat, poi.lon);
					const rawRating = poi.rating ? (typeof poi.rating === 'number' ? poi.rating : parseFloat(String(poi.rating))) : 0;
					const averageRating = !isNaN(rawRating) && rawRating > 0 ? rawRating : 0;
					const isCurrentlyRemoving = removingId === poi.id;

					return (
						<View key={favorite.id} style={[styles.favoriteRow, index < favorites.length - 1 && styles.favoriteDivider]}>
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
								<Pressable style={({pressed}) => [styles.favoriteLink, pressed && styles.favoriteLinkPressed]}>
									<ImageView
										source={{
											uri: getImageUrl({
												path: favorite.image.url,
												cdn: config.CONTENT_DELIVERY_NETWORK,
												processed: favorite.image.processed,
												size: 'thumbnail',
											}),
										}}
										style={styles.favoriteImage}
									/>
									<View style={styles.favoriteCopy}>
										<Text style={styles.favoriteTitle} numberOfLines={1}>
											{poi.name}
										</Text>
										{locationName ? (
											<View style={styles.locationRow}>
												<MaterialCommunityIcons name="map-marker" size={14} color="#0284c7" />
												<Text style={styles.locationText} numberOfLines={1}>
													{locationName}
												</Text>
											</View>
										) : null}
										<View style={styles.metadataRow}>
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
											{averageRating > 0 && (
												<View style={styles.ratingBadge}>
													<Ionicons name="star" size={12} color="#f59e0b" />
													<Text style={styles.ratingText}>{averageRating.toFixed(1)}</Text>
												</View>
											)}
											{distanceText && (
												<View style={styles.distanceRow}>
													<MaterialCommunityIcons name="navigation-variant-outline" size={12} color="#0369a1" />
													<Text style={styles.distanceText}>{distanceText}</Text>
												</View>
											)}
										</View>
										{description ? (
											<Text style={styles.cardDescription} numberOfLines={2}>
												{description}
											</Text>
										) : null}
									</View>
									<Ionicons name="chevron-forward" size={17} color="#94a3b8" />
								</Pressable>
							</Link>
							<Pressable
								onPress={() => handleRemoveFavorite(poi.id, poi.name)}
								disabled={isCurrentlyRemoving}
								style={({pressed}) => [styles.removeButton, pressed && styles.removeButtonPressed]}
								hitSlop={6}
								accessibilityRole="button"
								accessibilityLabel={`Remove ${poi.name} from ${selectedList?.name ?? 'this list'}`}
							>
								{isCurrentlyRemoving ? (
									<ActivityIndicator size="small" color="#be123c" />
								) : (
									<>
										<Ionicons name="trash-outline" size={15} color="#be123c" />
										<Text style={styles.removeButtonText}>Remove</Text>
									</>
								)}
							</Pressable>
						</View>
					);
				})}
			</ProfileSection>
		</>
	);
}

type PointOfInterestListFormProps = {
	list?: PointOfInterestListType;
	onSaved: (list: PointOfInterestListType, isNew: boolean) => Promise<void>;
	onDeleted: () => Promise<void>;
};

function PointOfInterestListForm({list, onSaved, onDeleted}: PointOfInterestListFormProps) {
	const [name, setName] = useState(list?.name ?? '');
	const [icon, setIcon] = useState<PointOfInterestListIcon>(list?.icon ?? 'bookmark-outline');
	const {mutate: createListMutation, loading: isCreating} = useApiMutation('location', 'PointOfInterestController', 'createPointOfInterestList');
	const {mutate: updateListMutation, loading: isUpdating} = useApiMutation('location', 'PointOfInterestController', 'updatePointOfInterestList');
	const {mutate: deleteListMutation, loading: isDeleting} = useApiMutation('location', 'PointOfInterestController', 'deletePointOfInterestList');

	const handleSave = async () => {
		const trimmedName = name.trim();
		if (!trimmedName) return;

		const savedList = list
			? await updateListMutation({id: list.id, name: trimmedName, icon})
			: await createListMutation({name: trimmedName, icon});
		if (!savedList) return;

		formStore.clearForm();
		await onSaved(savedList, !list);
	};

	const confirmDelete = () => {
		if (!list || list.isDefault) return;

		alertStore.showAlert({
			title: 'Delete list?',
			message: `Your list “${list.name}” will be permanently deleted.`,
			type: 'warning',
			buttons: [
				{text: 'Cancel', style: 'cancel'},
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						const response = await deleteListMutation({id: list.id});
						if (!response?.success) return;
						formStore.clearForm();
						await onDeleted();
					},
				},
			],
		});
	};

	const isSaving = isCreating || isUpdating;
	const isDisabled = isSaving || !name.trim();

	return (
		<>
			<Text style={listStyles.modalTitle}>{list ? 'Edit list' : 'Create a list'}</Text>
			<Text style={listStyles.formLabel}>List name</Text>
			<TextInput
				value={name}
				onChangeText={setName}
				placeholder="e.g. Weekend hikes"
				placeholderTextColor="rgba(255, 255, 255, 0.45)"
				maxLength={100}
				style={listStyles.listNameInput}
				autoFocus
				autoCapitalize="words"
				accessibilityLabel="List name"
			/>
			<Text style={listStyles.formLabel}>Choose an icon</Text>
			<IconPicker icons={POINT_OF_INTEREST_LIST_ICONS} value={icon} onChange={setIcon} appearance="dark" />
			<View style={listStyles.modalActions}>
				{list && !list.isDefault && (
					<Pressable
						onPress={confirmDelete}
						disabled={isDeleting}
						style={listStyles.deleteButton}
						accessibilityRole="button"
						accessibilityLabel={isDeleting ? 'Deleting list' : 'Delete list'}
					>
						<Ionicons name="trash-outline" size={16} color="#fca5a5" />
						<Text style={listStyles.deleteButtonText}>{isDeleting ? 'Deleting…' : 'Delete'}</Text>
					</Pressable>
				)}
				<Pressable onPress={() => formStore.clearForm()} style={listStyles.cancelButton} accessibilityRole="button">
					<Text style={listStyles.cancelButtonText}>Cancel</Text>
				</Pressable>
				<Pressable
					onPress={handleSave}
					disabled={isDisabled}
					style={[listStyles.saveButton, isDisabled && listStyles.saveButtonDisabled]}
					accessibilityRole="button"
				>
					<Ionicons name={list ? 'checkmark' : 'add'} size={18} color="#ffffff" />
					<Text style={listStyles.saveButtonText}>{isCreating ? 'Creating…' : isUpdating ? 'Saving…' : list ? 'Save' : 'Create'}</Text>
				</Pressable>
			</View>
		</>
	);
}

const styles = StyleSheet.create({
	loadingContainer: {
		paddingVertical: 50,
		alignItems: 'center',
		justifyContent: 'center',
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
		alignItems: 'center',
		justifyContent: 'center',
		gap: 10,
		paddingVertical: 20,
	},
	emptyIconCircle: {
		width: 56,
		height: 56,
		borderRadius: 28,
		backgroundColor: '#f0f9ff',
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: '#bae6fd',
	},
	emptyTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#0f172a',
		textAlign: 'center',
	},
	emptySubtitle: {
		fontSize: 13,
		color: '#64748b',
		textAlign: 'center',
		lineHeight: 19,
		maxWidth: 420,
		marginBottom: 6,
	},
	exploreButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: '#0284c7',
		paddingVertical: 10,
		paddingHorizontal: 16,
		borderRadius: 10,
	},
	exploreButtonPressed: {
		opacity: 0.75,
	},
	exploreButtonText: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '600',
	},
	favoriteRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingVertical: 12,
	},
	favoriteDivider: {
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#edf0f2',
	},
	favoriteLink: {
		flex: 1,
		minWidth: 0,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		padding: 4,
		borderRadius: 10,
	},
	favoriteLinkPressed: {
		backgroundColor: '#f8fafc',
	},
	favoriteImage: {
		width: 64,
		height: 64,
		borderRadius: 10,
		backgroundColor: '#e2e8f0',
	},
	favoriteCopy: {
		flex: 1,
		minWidth: 0,
		gap: 5,
	},
	favoriteTitle: {
		color: '#212529',
		fontSize: 15,
		fontWeight: '700',
		lineHeight: 20,
	},
	metadataRow: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 6,
	},
	difficultyBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		paddingHorizontal: 7,
		paddingVertical: 3,
		borderRadius: 7,
		borderWidth: 1,
	},
	difficultyText: {
		fontSize: 11,
		fontWeight: '700',
	},
	ratingBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		paddingHorizontal: 7,
		paddingVertical: 3,
		borderWidth: 1,
		borderColor: '#fde68a',
		borderRadius: 7,
		backgroundColor: '#fffbeb',
	},
	ratingText: {
		color: '#92400e',
		fontSize: 11,
		fontWeight: '700',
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
		minWidth: 0,
	},
	distanceRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		paddingHorizontal: 7,
		paddingVertical: 3,
		borderRadius: 7,
		backgroundColor: '#f0f9ff',
	},
	distanceText: {
		fontSize: 11,
		color: '#0369a1',
		fontWeight: '500',
	},
	cardDescription: {
		fontSize: 12,
		color: '#64748b',
		lineHeight: 17,
	},
	removeButton: {
		minHeight: 36,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 5,
		paddingHorizontal: 9,
		borderWidth: 1,
		borderColor: '#fecdd3',
		borderRadius: 9,
		backgroundColor: '#fff1f2',
	},
	removeButtonPressed: {
		backgroundColor: '#ffe4e6',
	},
	removeButtonText: {
		fontSize: 11,
		fontWeight: '600',
		color: '#be123c',
	},
});

const listStyles = StyleSheet.create({
	selectorContainer: {
		padding: 12,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		borderRadius: 14,
		backgroundColor: '#ffffff',
		gap: 10,
	},
	selectorLabel: {
		color: '#64748b',
		fontSize: 11,
		fontWeight: '700',
		letterSpacing: 0.8,
	},
	selectorRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 7,
	},
	selectedListTab: {
		flex: 1,
		minWidth: 0,
		minHeight: 44,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingHorizontal: 11,
		borderWidth: 1,
		borderColor: '#cbd5e1',
		borderRadius: 10,
		backgroundColor: '#f8fafc',
	},
	selectedListTabPressed: {
		backgroundColor: '#f1f5f9',
	},
	selectedListText: {
		flex: 1,
		minWidth: 0,
		color: '#0f172a',
		fontWeight: '600',
		fontSize: 14,
	},
	listDropdown: {
		marginTop: 2,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		borderRadius: 12,
		backgroundColor: '#ffffff',
		overflow: 'hidden',
	},
	dropdownTitle: {
		paddingHorizontal: 12,
		paddingTop: 11,
		paddingBottom: 7,
		color: '#64748b',
		fontSize: 12,
		fontWeight: '600',
	},
	listOptions: {
		maxHeight: 220,
	},
	listOption: {
		minHeight: 44,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderTopWidth: 1,
		borderTopColor: '#f1f5f9',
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
		minHeight: 42,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 5,
		paddingHorizontal: 10,
		borderRadius: 10,
		backgroundColor: '#0284c7',
	},
	createButtonPressed: {
		opacity: 0.75,
	},
	createButtonText: {
		color: '#ffffff',
		fontSize: 12,
		fontWeight: '700',
	},
	editButton: {
		minHeight: 42,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 5,
		paddingHorizontal: 10,
		borderWidth: 1,
		borderColor: '#cbd5e1',
		borderRadius: 10,
		backgroundColor: '#f1f5f9',
	},
	editButtonText: {
		color: '#334155',
		fontSize: 12,
		fontWeight: '600',
	},
	modalTitle: {
		marginBottom: 18,
		fontSize: 20,
		fontWeight: '700',
		color: '#ffffff',
		textAlign: 'center',
	},
	formLabel: {
		marginBottom: 7,
		color: '#e2e8f0',
		fontSize: 13,
		fontWeight: '600',
	},
	listNameInput: {
		paddingHorizontal: 12,
		paddingVertical: 14,
		borderWidth: 1,
		borderColor: 'rgba(255, 255, 255, 0.22)',
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.08)',
		fontSize: 16,
		color: '#ffffff',
		marginBottom: 18,
	},
	modalActions: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'flex-end',
		gap: 8,
		marginTop: 24,
	},
	deleteButton: {
		marginRight: 'auto',
		minHeight: 44,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 7,
		paddingHorizontal: 12,
		paddingVertical: 11,
		borderWidth: 1,
		borderColor: 'rgba(248, 113, 113, 0.4)',
		borderRadius: 12,
		backgroundColor: 'rgba(255, 59, 48, 0.15)',
	},
	deleteButtonText: {
		color: '#fca5a5',
		fontWeight: '600',
	},
	cancelButton: {
		minHeight: 44,
		paddingHorizontal: 12,
		paddingVertical: 11,
		borderWidth: 1,
		borderColor: 'rgba(255, 255, 255, 0.15)',
		borderRadius: 12,
		backgroundColor: 'transparent',
	},
	cancelButtonText: {
		color: '#ffffff',
		fontWeight: '600',
	},
	saveButton: {
		minHeight: 44,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingHorizontal: 16,
		paddingVertical: 11,
		borderWidth: 1,
		borderColor: '#0284c7',
		borderRadius: 12,
		backgroundColor: '#0284c7',
	},
	saveButtonDisabled: {
		borderColor: '#475569',
		backgroundColor: '#475569',
		opacity: 0.6,
	},
	saveButtonText: {
		color: '#ffffff',
		fontSize: 16,
		fontWeight: '600',
	},
});
