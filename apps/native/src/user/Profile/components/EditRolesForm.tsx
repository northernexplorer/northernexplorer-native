import {NEButton} from '@northernexplorer/ui';
import {createElement, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {RolesEnum} from '@northernexplorer/types';
import styles from '~/user/styles';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {formStore} from '~/core/formStore';

export function showEditRolesForm(userId: string, username: string, initialRoles: RolesEnum[], onSaved: () => Promise<unknown>) {
	const roleForm = () => createElement(EditRolesForm, {userId, username, initialRoles, onSaved, isActive: () => formStore.isActive(roleForm)});
	formStore.showForm(roleForm);
}

function EditRolesForm({
	userId,
	username,
	initialRoles,
	onSaved,
	isActive,
}: {
	userId: string;
	username: string;
	initialRoles: RolesEnum[];
	onSaved: () => Promise<unknown>;
	isActive: () => boolean;
}) {
	const [roles, setRoles] = useState<RolesEnum[]>(initialRoles);
	const {mutate, loading: saving} = useApiMutation('user', 'UserController', 'setRoles');
	const saveRoles = async () => {
		if (saving) return;
		const response = await mutate({userId, roles});
		if (response?.success) {
			if (isActive()) formStore.clearForm();
			await onSaved();
		} else if (response?.error) {
			alertStore.showAlert({message: response.error, type: 'error'});
		}
	};

	return (
		<>
			<Text style={roleStyles.title}>Edit roles for {username}</Text>
			{Object.values(RolesEnum).map(role => {
				const checked = roles.includes(role);
				return (
					<NEButton
						unstyled
						primitive="pressable"
						key={role}
						accessibilityRole="checkbox"
						accessibilityState={{checked, disabled: saving}}
						style={roleStyles.option}
						disabled={saving}
						onPress={() => setRoles(current => (current.includes(role) ? current.filter(item => item !== role) : [...current, role]))}
					>
						<Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color="#0088cc" />
						<Text style={roleStyles.text}>{role}</Text>
					</NEButton>
				);
			})}
			<View style={roleStyles.actions}>
				<NEButton unstyled primitive="pressable" style={styles.secondaryButton} disabled={saving} onPress={() => formStore.clearForm()}>
					<Text style={styles.secondaryButtonText}>Cancel</Text>
				</NEButton>
				<NEButton unstyled primitive="pressable" style={styles.button} disabled={saving} onPress={saveRoles}>
					{saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>Save</Text>}
				</NEButton>
			</View>
		</>
	);
}

const roleStyles = StyleSheet.create({
	title: {fontSize: 18, fontWeight: '700', color: '#ffffff', marginBottom: 16},
	text: {color: '#ffffff'},
	option: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10},
	actions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 20},
});
