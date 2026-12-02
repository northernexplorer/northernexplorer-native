import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {type ComponentType, useState} from 'react';
import {formStore} from '~/core/formStore';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {styles as pointOfInterestStyles} from '../styles';

type PoiProps = {
	pointOfInterestId: string;
};

export function AddNewPointOfInterestFavorite({pointOfInterestId}: PoiProps) {
	const authentication = useAuthentication();
	const {data: lists, refetch: refetchLists} = useApiFetch(
		'location',
		'PointOfInterestController',
		'getPointOfInterestLists',
		authentication?.userId ? {pointOfInterestId} : null,
	);
	const isInAnyList = Boolean(lists?.some(list => list.containsPointOfInterest));

	if (!authentication?.userId) {
		return null;
	}

	return (
		<>
			<View style={styles.actions}>
				<Pressable
					onPress={() => {
						const pickerForm: ComponentType = () => (
							<PointOfInterestListPickerForm
								pointOfInterestId={pointOfInterestId}
								formComponent={pickerForm}
								onMembershipSaved={() => {
									void refetchLists();
								}}
							/>
						);
						formStore.showForm(pickerForm);
					}}
					style={({pressed}) => [pointOfInterestStyles.listActionButton, {alignSelf: 'stretch'}, pressed && styles.favoriteButtonPressed]}
					accessibilityRole="button"
					accessibilityLabel={isInAnyList ? 'Saved to a list' : 'Save to a list'}
				>
					<Ionicons name={isInAnyList ? 'bookmark' : 'bookmark-outline'} size={18} color={isInAnyList ? '#0088cc' : '#64748b'} />
				</Pressable>
			</View>
		</>
	);
}

function PointOfInterestListPickerForm({
	pointOfInterestId,
	formComponent,
	onMembershipSaved,
}: PoiProps & {formComponent: ComponentType; onMembershipSaved: () => void}) {
	const authentication = useAuthentication();
	const {height} = useWindowDimensions();
	const {mutate: unfavoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'unmarkPointOfInterestFavorite');
	const {mutate: favoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'createPointOfInterestFavorite');
	const [savingListId, setSavingListId] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const [draftMembership, setDraftMembership] = useState<Record<string, boolean>>({});
	const [savedMembership, setSavedMembership] = useState<Record<string, boolean>>({});
	const {
		data: lists,
		loading: listsLoading,
		refetch: refetchLists,
	} = useApiFetch('location', 'PointOfInterestController', 'getPointOfInterestLists', authentication?.userId ? {pointOfInterestId} : null);

	const getSavedMembership = (listId: string, containsPointOfInterest: boolean) => savedMembership[listId] ?? Boolean(containsPointOfInterest);
	const getDraftMembership = (listId: string, containsPointOfInterest: boolean) =>
		draftMembership[listId] ?? getSavedMembership(listId, containsPointOfInterest);

	const saveMembershipChanges = async () => {
		if (!lists || isSaving || !formStore.isActive(formComponent)) return;

		const changedLists = lists.filter(
			list =>
				getDraftMembership(list.id, Boolean(list.containsPointOfInterest)) !==
				getSavedMembership(list.id, Boolean(list.containsPointOfInterest)),
		);
		if (changedLists.length === 0) {
			formStore.clearForm();
			return;
		}

		setIsSaving(true);
		let hasSuccessfulChanges = false;
		let allChangesSaved = true;

		try {
			for (const list of changedLists) {
				if (!formStore.isActive(formComponent)) {
					allChangesSaved = false;
					break;
				}

				setSavingListId(list.id);
				const shouldBeInList = getDraftMembership(list.id, Boolean(list.containsPointOfInterest));
				const result = shouldBeInList
					? await favoriteMutation({id: pointOfInterestId, listId: list.id})
					: await unfavoriteMutation({id: pointOfInterestId, listId: list.id});

				if (!result?.success) {
					allChangesSaved = false;
					break;
				}

				hasSuccessfulChanges = true;
				onMembershipSaved();
				if (!formStore.isActive(formComponent)) {
					allChangesSaved = false;
					break;
				}

				setSavedMembership(current => ({...current, [list.id]: shouldBeInList}));
			}

			if (hasSuccessfulChanges && formStore.isActive(formComponent)) await refetchLists();
			if (allChangesSaved && formStore.isActive(formComponent)) formStore.clearForm();
		} finally {
			if (formStore.isActive(formComponent)) {
				setSavingListId(null);
				setIsSaving(false);
			}
		}
	};

	const hasChanges = Boolean(
		lists?.some(
			list =>
				getDraftMembership(list.id, Boolean(list.containsPointOfInterest)) !==
				getSavedMembership(list.id, Boolean(list.containsPointOfInterest)),
		),
	);

	return (
		<View>
			<View style={styles.modalHeader}>
				<Text style={styles.modalTitle}>Save to a list</Text>
				<Pressable onPress={() => formStore.clearForm()} accessibilityRole="button" accessibilityLabel="Close list picker">
					<Ionicons name="close" size={22} color="rgba(255, 255, 255, 0.7)" />
				</Pressable>
			</View>
			{listsLoading && !lists ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="small" color="#38bdf8" />
				</View>
			) : (
				<ScrollView style={{maxHeight: Math.min(480, Math.max(100, height - 260))}}>
					{(lists ?? []).map(list => (
						<Pressable
							key={list.id}
							onPress={() =>
								setDraftMembership(current => ({
									...current,
									[list.id]: !getDraftMembership(list.id, Boolean(list.containsPointOfInterest)),
								}))
							}
							disabled={isSaving}
							style={({pressed}) => [styles.listRow, pressed && styles.listRowPressed]}
							accessibilityRole="checkbox"
							accessibilityLabel={list.name}
							accessibilityState={{
								checked: getDraftMembership(list.id, Boolean(list.containsPointOfInterest)),
								disabled: isSaving,
							}}
						>
							<Ionicons name={list.icon} size={20} color="rgba(255, 255, 255, 0.7)" />
							<View style={styles.membershipIndicator}>
								{savingListId === list.id ? (
									<ActivityIndicator size="small" color="#38bdf8" />
								) : (
									<Ionicons
										name={
											getDraftMembership(list.id, Boolean(list.containsPointOfInterest))
												? 'checkmark-circle'
												: 'ellipse-outline'
										}
										size={20}
										color={
											getDraftMembership(list.id, Boolean(list.containsPointOfInterest))
												? '#38bdf8'
												: 'rgba(255, 255, 255, 0.45)'
										}
									/>
								)}
							</View>
							<Text style={styles.listName} numberOfLines={1} ellipsizeMode="tail">
								{list.name}
							</Text>
							{list.isDefault && <Text style={styles.defaultListLabel}>Default</Text>}
						</Pressable>
					))}
				</ScrollView>
			)}
			<Pressable
				onPress={saveMembershipChanges}
				disabled={isSaving || !hasChanges}
				style={({pressed}) => [styles.saveButton, pressed && styles.listRowPressed, (isSaving || !hasChanges) && styles.disabledButton]}
				accessibilityRole="button"
				accessibilityLabel="Save list changes"
				accessibilityState={{disabled: isSaving || !hasChanges}}
			>
				{isSaving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.saveButtonText}>Save</Text>}
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	actions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	favoriteButtonPressed: {
		opacity: 0.75,
	},
	modalHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12,
	},
	modalTitle: {
		flex: 1,
		fontSize: 20,
		fontWeight: '700',
		color: '#ffffff',
		textAlign: 'center',
		letterSpacing: 0.4,
	},
	loadingContainer: {
		paddingVertical: 12,
		alignItems: 'center',
	},
	membershipIndicator: {
		width: 20,
		height: 20,
		alignItems: 'center',
		justifyContent: 'center',
	},
	listRow: {
		minHeight: 52,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderBottomWidth: 1,
		borderBottomColor: 'rgba(255, 255, 255, 0.1)',
		paddingHorizontal: 2,
	},
	listRowPressed: {
		backgroundColor: 'rgba(255, 255, 255, 0.08)',
	},
	listName: {
		flex: 1,
		fontSize: 15,
		fontWeight: '500',
		color: 'rgba(255, 255, 255, 0.9)',
	},
	defaultListLabel: {
		fontSize: 11,
		fontWeight: '600',
		color: '#FF9F0A',
	},
	saveButton: {
		backgroundColor: 'rgba(255, 255, 255, 0.12)',
		borderWidth: 1,
		borderColor: 'rgba(255, 255, 255, 0.15)',
		paddingVertical: 14,
		borderRadius: 12,
		alignItems: 'center',
		marginTop: 16,
	},
	disabledButton: {
		opacity: 0.5,
	},
	saveButtonText: {
		color: '#ffffff',
		fontSize: 16,
		fontWeight: '600',
	},
});
