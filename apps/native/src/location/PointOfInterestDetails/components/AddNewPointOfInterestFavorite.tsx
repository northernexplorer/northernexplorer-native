import {NEButton} from '@northernexplorer/ui';
import {type ComponentType} from 'react';
import {StyleSheet, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {styles as pointOfInterestStyles} from '../styles';
import {PointOfInterestListPickerForm} from './PointOfInterestListPickerForm';
import {formStore} from '~/core/formStore';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AddNewPointOfInterestFavorite({pointOfInterestId}: {pointOfInterestId: string}) {
	const authentication = useAuthentication();
	const {data: lists, refetch: refetchLists} = useApiFetch(
		'location',
		'PointOfInterestController',
		'getPointOfInterestLists',
		authentication?.userId ? {pointOfInterestId} : null,
	);
	const isInAnyList = Boolean(lists?.some(list => list.containsPointOfInterest));
	if (!authentication?.userId) return null;
	return (
		<View style={styles.actions}>
			<NEButton
				unstyled
				primitive="pressable"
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
			</NEButton>
		</View>
	);
}

const styles = StyleSheet.create({
	actions: {flexDirection: 'row', alignItems: 'center', gap: 8},
	favoriteButtonPressed: {opacity: 0.75},
});
