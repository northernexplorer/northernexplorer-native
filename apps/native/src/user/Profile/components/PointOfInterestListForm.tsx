import {useState} from 'react';
import {Text, TextInput, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {NEButton, NEIconPicker} from '@northernexplorer/ui';
import {POINT_OF_INTEREST_LIST_ICONS, PointOfInterestListIcon, PointOfInterestListType} from '@northernexplorer/types';
import type {listStyles} from './FavoritesPointsOfInterest';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {formStore} from '~/core/formStore';

type PointOfInterestListFormProps = {
	list?: PointOfInterestListType;
	listStyles: typeof listStyles;
	onSaved: (list: PointOfInterestListType, isNew: boolean) => Promise<void>;
	onDeleted: () => Promise<void>;
};

export function PointOfInterestListForm({list, listStyles, onSaved, onDeleted}: PointOfInterestListFormProps) {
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
			<NEIconPicker icons={POINT_OF_INTEREST_LIST_ICONS} value={icon} onChange={setIcon} appearance="dark" />
			<View style={listStyles.modalActions}>
				{list && !list.isDefault && (
					<NEButton
						unstyled
						primitive="pressable"
						onPress={confirmDelete}
						disabled={isDeleting}
						style={listStyles.deleteButton}
						accessibilityRole="button"
						accessibilityLabel={isDeleting ? 'Deleting list' : 'Delete list'}
					>
						<Ionicons name="trash-outline" size={16} color="#fca5a5" />
						<Text style={listStyles.deleteButtonText}>{isDeleting ? 'Deleting…' : 'Delete'}</Text>
					</NEButton>
				)}
				<NEButton
					unstyled
					primitive="pressable"
					onPress={() => formStore.clearForm()}
					style={listStyles.cancelButton}
					accessibilityRole="button"
				>
					<Text style={listStyles.cancelButtonText}>Cancel</Text>
				</NEButton>
				<NEButton
					unstyled
					primitive="pressable"
					onPress={handleSave}
					disabled={isDisabled}
					style={[listStyles.saveButton, isDisabled && listStyles.saveButtonDisabled]}
					accessibilityRole="button"
				>
					<Ionicons name={list ? 'checkmark' : 'add'} size={18} color="#ffffff" />
					<Text style={listStyles.saveButtonText}>{isCreating ? 'Creating…' : isUpdating ? 'Saving…' : list ? 'Save' : 'Create'}</Text>
				</NEButton>
			</View>
		</>
	);
}
