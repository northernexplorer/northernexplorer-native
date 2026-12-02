import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useState} from 'react';
import {formStore} from '~/core/formStore';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

type PoiProps = {
	pointOfInterestId: string;
};

export function AddNewPointOfInterestFavorite({pointOfInterestId}: PoiProps) {
	const authentication = useAuthentication();

	if (!authentication?.userId) {
		return null;
	}

	return (
		<>
			<View style={styles.actions}>
				<Pressable
					onPress={() => formStore.showForm(() => <PointOfInterestListPickerForm pointOfInterestId={pointOfInterestId} />)}
					style={({pressed}) => [styles.listButton, pressed && styles.favoriteButtonPressed]}
					accessibilityRole="button"
					accessibilityLabel="Save to a list"
				>
					<Ionicons name="bookmark-outline" size={18} color="#64748b" />
				</Pressable>
			</View>
		</>
	);
}

function PointOfInterestListPickerForm({pointOfInterestId}: PoiProps) {
	const authentication = useAuthentication();
	const {height} = useWindowDimensions();
	const {mutate: unfavoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'unmarkPointOfInterestFavorite');
	const {mutate: favoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'createPointOfInterestFavorite');
	const [savingListId, setSavingListId] = useState<string | null>(null);
	const {
		data: lists,
		loading: listsLoading,
		refetch: refetchLists,
	} = useApiFetch('location', 'PointOfInterestController', 'getPointOfInterestLists', authentication?.userId ? {pointOfInterestId} : null);

	const toggleListMembership = async (listId: string, isInList: boolean) => {
		setSavingListId(listId);
		try {
			if (isInList) {
				await unfavoriteMutation({id: pointOfInterestId, listId});
			} else {
				await favoriteMutation({id: pointOfInterestId, listId});
			}
			await refetchLists();
		} finally {
			setSavingListId(null);
		}
	};

	return (
		<View>
			<View style={styles.modalHeader}>
				<Text style={styles.modalTitle}>Save to a list</Text>
				<Pressable onPress={() => formStore.clearForm()} accessibilityRole="button" accessibilityLabel="Close list picker">
					<Ionicons name="close" size={22} color="rgba(255, 255, 255, 0.7)" />
				</Pressable>
			</View>
			{listsLoading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="small" color="#38bdf8" />
				</View>
			) : (
				<ScrollView style={{maxHeight: Math.min(480, Math.max(100, height - 260))}}>
					{(lists ?? []).map(list => (
						<Pressable
							key={list.id}
							onPress={() => toggleListMembership(list.id, Boolean(list.containsPointOfInterest))}
							disabled={savingListId !== null}
							style={({pressed}) => [styles.listRow, pressed && styles.listRowPressed]}
							accessibilityRole="checkbox"
							accessibilityLabel={list.name}
							accessibilityState={{checked: Boolean(list.containsPointOfInterest)}}
						>
							{savingListId === list.id ? (
								<ActivityIndicator size="small" color="#38bdf8" />
							) : (
								<>
									<Ionicons name={list.icon} size={20} color="rgba(255, 255, 255, 0.7)" />
									<Ionicons
										name={list.containsPointOfInterest ? 'checkmark-circle' : 'ellipse-outline'}
										size={20}
										color={list.containsPointOfInterest ? '#38bdf8' : 'rgba(255, 255, 255, 0.45)'}
									/>
								</>
							)}
							<Text style={styles.listName} numberOfLines={1} ellipsizeMode="tail">
								{list.name}
							</Text>
							{list.isDefault && <Text style={styles.defaultListLabel}>Default</Text>}
						</Pressable>
					))}
				</ScrollView>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	actions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	listButton: {
		width: 34,
		height: 34,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#f8fafc',
		borderRadius: 17,
		borderWidth: 1,
		borderColor: '#e2e8f0',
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
});
