import {StyleSheet, View} from 'react-native';
import {NEButton} from './NEButton';

interface FormActionsProps {
	onCancel: () => void;
	onSubmit: () => void;
	onDelete?: () => void;
	loading?: boolean;
	submitLabel?: string;
	submitDisabled?: boolean;
	deleteLabel?: string;
	deleteLoading?: boolean;
	deleteDisabled?: boolean;
}

export function NEFormActions({
	onCancel,
	onSubmit,
	onDelete,
	loading,
	submitLabel = 'Save Changes',
	submitDisabled = false,
	deleteLabel = 'Delete',
	deleteLoading,
	deleteDisabled = false,
}: FormActionsProps) {
	const isSubmitDisabled = Boolean(loading || submitDisabled);
	const cancelButton = (
		<NEButton type="secondary" label="Cancel" style={onDelete ? styles.actionButton : styles.button} onPress={onCancel} disabled={loading} />
	);
	const submitButton = (
		<NEButton
			label={submitLabel}
			loading={loading}
			style={onDelete ? styles.actionButton : styles.button}
			onPress={onSubmit}
			disabled={isSubmitDisabled}
		/>
	);
	return (
		<View style={onDelete ? styles.deleteButtonRow : styles.buttonRow}>
			{onDelete && (
				<NEButton
					type="negative"
					label={deleteLabel}
					style={styles.actionButton}
					onPress={onDelete}
					disabled={loading || deleteDisabled}
					loading={deleteLoading}
				/>
			)}
			{onDelete ? (
				<View style={styles.actionButtons}>
					{cancelButton}
					{submitButton}
				</View>
			) : (
				<>
					{cancelButton}
					{submitButton}
				</>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	buttonRow: {flexDirection: 'row', gap: 12, marginTop: 24},
	button: {flex: 1},
	deleteButtonRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 24},
	actionButtons: {flexDirection: 'row', gap: 12, marginLeft: 'auto', flexShrink: 1},
	actionButton: {flexShrink: 1},
});
