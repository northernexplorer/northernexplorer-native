import React from 'react';
import {ActivityIndicator, StyleSheet, Text, TouchableOpacity, View} from 'react-native';

interface FormActionsProps {
	onCancel: () => void;
	onSubmit: () => void;
	loading?: boolean;
	submitLabel?: string;
	submitDisabled?: boolean;
}

export function FormActions({onCancel, onSubmit, loading, submitLabel = 'Save Changes', submitDisabled = false}: FormActionsProps) {
	const isSubmitDisabled = Boolean(loading || submitDisabled);
	return (
		<View style={styles.buttonRow}>
			<TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onCancel} disabled={loading}>
				<Text style={styles.cancelButtonText}>Cancel</Text>
			</TouchableOpacity>
			<TouchableOpacity
				style={[styles.button, styles.saveButton, isSubmitDisabled && styles.disabledButton]}
				onPress={onSubmit}
				disabled={isSubmitDisabled}
			>
				{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>{submitLabel}</Text>}
			</TouchableOpacity>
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
