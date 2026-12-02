import {ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useState} from 'react';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

type PoiProps = {
	pointOfInterestId: string;
};

export function AddNewPointOfInterestFavorite({pointOfInterestId}: PoiProps) {
	const authentication = useAuthentication();
	const {mutate: unfavoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'unmarkPointOfInterestFavorite');
	const {mutate: favoriteMutation} = useApiMutation('location', 'PointOfInterestController', 'createPointOfInterestFavorite');
	const [isListPickerVisible, setIsListPickerVisible] = useState(false);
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

	if (!authentication?.userId) {
		return null;
	}

	return (
		<>
			<View style={styles.actions}>
				<Pressable
					onPress={() => setIsListPickerVisible(true)}
					style={({pressed}) => [styles.listButton, pressed && styles.favoriteButtonPressed]}
					accessibilityRole="button"
					accessibilityLabel="Save to a list"
				>
					<Ionicons name="bookmark-outline" size={18} color="#64748b" />
				</Pressable>
			</View>
			<Modal visible={isListPickerVisible} transparent animationType="fade" onRequestClose={() => setIsListPickerVisible(false)}>
				<View style={styles.modalOverlay}>
					<View style={styles.modalContent}>
						<View style={styles.modalHeader}>
							<Text style={styles.modalTitle}>Save to a list</Text>
							<Pressable
								onPress={() => setIsListPickerVisible(false)}
								accessibilityRole="button"
								accessibilityLabel="Close list picker"
							>
								<Ionicons name="close" size={22} color="#64748b" />
							</Pressable>
						</View>
						{listsLoading ? (
							<Text style={styles.modalMessage}>Loading lists…</Text>
						) : (
							<ScrollView>
								{(lists ?? []).map(list => (
									<Pressable
										key={list.id}
										onPress={() => toggleListMembership(list.id, Boolean(list.containsPointOfInterest))}
										disabled={savingListId !== null}
										style={({pressed}) => [styles.listRow, pressed && styles.listRowPressed]}
										accessibilityRole="checkbox"
										accessibilityState={{checked: Boolean(list.containsPointOfInterest)}}
									>
										{savingListId === list.id ? (
											<ActivityIndicator size="small" color="#0284c7" />
										) : (
											<>
												<Ionicons name={list.icon} size={20} color="#64748b" />
												<Ionicons
													name={list.containsPointOfInterest ? 'checkmark-circle' : 'ellipse-outline'}
													size={20}
													color={list.containsPointOfInterest ? '#0284c7' : '#94a3b8'}
												/>
											</>
										)}
										<Text style={styles.listName}>{list.name}</Text>
										{list.isDefault && <Text style={styles.defaultListLabel}>Default</Text>}
									</Pressable>
								))}
							</ScrollView>
						)}
					</View>
				</View>
			</Modal>
		</>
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
	modalOverlay: {
		flex: 1,
		justifyContent: 'center',
		padding: 24,
		backgroundColor: 'rgba(15, 23, 42, 0.45)',
	},
	modalContent: {
		maxHeight: '80%',
		padding: 20,
		borderRadius: 16,
		backgroundColor: '#ffffff',
	},
	modalHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 8,
	},
	modalTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#0f172a',
	},
	modalMessage: {
		paddingVertical: 12,
		color: '#64748b',
	},
	listRow: {
		minHeight: 48,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderBottomWidth: 1,
		borderBottomColor: '#f1f5f9',
	},
	listRowPressed: {
		backgroundColor: '#f8fafc',
	},
	listName: {
		flex: 1,
		fontSize: 15,
		fontWeight: '500',
		color: '#334155',
	},
	defaultListLabel: {
		fontSize: 11,
		fontWeight: '600',
		color: '#b45309',
	},
});
