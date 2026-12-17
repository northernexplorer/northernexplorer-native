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
			<NEButton type="secondary" label="Cancel" style={styles.button} onPress={onCancel} disabled={loading} />
			<NEButton label={submitLabel} loading={loading} style={styles.button} onPress={onSubmit} disabled={isSubmitDisabled} />
		</View>
	);
}

const styles = StyleSheet.create({
	buttonRow: {flexDirection: 'row', gap: 12, marginTop: 24},
	button: {flex: 1},
});
