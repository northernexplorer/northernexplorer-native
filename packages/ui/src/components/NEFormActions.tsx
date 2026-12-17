import {StyleSheet, View} from 'react-native';
import {NEButton} from './NEButton';

interface FormActionsProps {
	onCancel: () => void;
	onSubmit: () => void;
	loading?: boolean;
	submitLabel?: string;
	submitDisabled?: boolean;
}

export function NEFormActions({onCancel, onSubmit, loading, submitLabel = 'Save Changes', submitDisabled = false}: FormActionsProps) {
	const isSubmitDisabled = Boolean(loading || submitDisabled);
	return (
		<View style={styles.buttonRow}>
			<NEButton
				unstyled
				label="Cancel"
				textStyle={styles.cancelButtonText}
				style={[styles.button, styles.cancelButton]}
				onPress={onCancel}
				disabled={loading}
			/>
			<NEButton
				unstyled
				label={submitLabel}
				textStyle={styles.saveButtonText}
				loading={loading}
				style={[styles.button, styles.saveButton, isSubmitDisabled && styles.disabledButton]}
				onPress={onSubmit}
				disabled={isSubmitDisabled}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	buttonRow: {flexDirection: 'row', gap: 12, marginTop: 24},
	button: {flex: 1, paddingVertical: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
	saveButton: {backgroundColor: '#0088cc'},
	saveButtonText: {color: '#FFFFFF', fontSize: 16, fontWeight: '600'},
	cancelButton: {backgroundColor: '#E5E5EA'},
	cancelButtonText: {color: '#3A3A3C', fontSize: 16, fontWeight: '600'},
	disabledButton: {opacity: 0.6},
});
