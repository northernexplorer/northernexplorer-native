import {useEffect, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {PointOfInterestListType} from '@northernexplorer/types';
import {PointOfInterestListForm} from './PointOfInterestListForm';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useLocation} from '~/location/state/location/useLocation';
import {DestinationCard} from '~/location/DestinationList/DestinationCard';
import {alertStore} from '~/core/alertStore';
import {formStore} from '~/core/formStore';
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
		formStore.showForm(() => <PointOfInterestListForm listStyles={listStyles} onSaved={handleListSaved} onDeleted={handleListDeleted} />);
	};

	const openEditList = () => {
		if (!selectedList) return;
		const list = selectedList;
		setIsListDropdownOpen(false);
		formStore.showForm(() => (
			<PointOfInterestListForm list={list} listStyles={listStyles} onSaved={handleListSaved} onDeleted={handleListDeleted} />
		));
	};

	const listSelector = (
		<View style={listStyles.selectorContainer}>
			<Text style={listStyles.selectorLabel}>FAVORITE LIST</Text>
			<View style={listStyles.selectorRow}>
				<NEButton
					unstyled
					primitive="pressable"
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
				</NEButton>
				<NEButton
					unstyled
					primitive="pressable"
					style={({pressed}) => [listStyles.createButton, pressed && listStyles.createButtonPressed]}
					onPress={openCreateList}
					accessibilityRole="button"
					accessibilityLabel="Create a new list"
				>
					<Ionicons name="add" size={17} color="#ffffff" />
					<Text style={listStyles.createButtonText}>New list</Text>
				</NEButton>
				{selectedList && (
					<NEButton
						unstyled
						primitive="pressable"
						style={({pressed}) => [listStyles.editButton, pressed && listStyles.createButtonPressed]}
						onPress={openEditList}
						accessibilityRole="button"
						accessibilityLabel={`Edit ${selectedList.name}`}
					>
						<Ionicons name="pencil" size={16} color="#475569" />
						<Text style={listStyles.editButtonText}>Edit</Text>
					</NEButton>
				)}
			</View>
			{isListDropdownOpen && (
				<View style={listStyles.listDropdown}>
					<Text style={listStyles.dropdownTitle}>Choose a list</Text>
					<ScrollView style={listStyles.listOptions} keyboardShouldPersistTaps="handled">
						{lists.map(list => {
							const isSelected = selectedList?.id === list.id;
							return (
								<NEButton
									unstyled
									primitive="pressable"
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
								</NEButton>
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

	if (listsLoading || loading) {
		return (
			<View style={styles.loadingContainer}>
				<NESpinner />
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
							<NEButton
								unstyled
								primitive="pressable"
								style={({pressed}) => [styles.exploreButton, pressed && styles.exploreButtonPressed]}
							>
								<Ionicons name="compass-outline" size={17} color="#ffffff" />
								<Text style={styles.exploreButtonText}>Explore Destinations</Text>
							</NEButton>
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
				{favorites.map(favorite => {
					const poi = favorite.pointOfInterest;
					const isCurrentlyRemoving = removingId === poi.id;

					return (
						<View key={favorite.id} style={styles.favoriteRow}>
							<DestinationCard
								site={{...poi, image: favorite.image, country: {name: poi.country}, region: {name: poi.region}}}
								userCoords={coords}
							/>
							<NEButton
								unstyled
								primitive="pressable"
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
							</NEButton>
						</View>
					);
				})}
			</ProfileSection>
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
		marginBottom: 16,
	},
	removeButton: {
		alignSelf: 'flex-end',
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

export const listStyles = StyleSheet.create({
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
