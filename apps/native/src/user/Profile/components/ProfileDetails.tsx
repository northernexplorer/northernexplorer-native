import {useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {Link} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {RolesEnum} from '@northernexplorer/types';
import {formatDate, Spinner} from '@northernexplorer/tools-web';
import styles from '~/user/styles';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {formStore} from '~/core/formStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileField, ProfileSection} from '~/user/Profile/components/ProfileSection';

type Props = {
	username: string;
};

export function ProfileDetails({username}: Props) {
	const authentication = useAuthentication();
	const isOwner = authentication?.username === username;
	const isAdmin = authentication?.roles?.includes(RolesEnum.Admin) ?? false;
	const {data, loading, refetch} = useApiFetch('user', 'UserController', 'getByUsername', {
		username,
	});
	if (loading || !data) return <Spinner />;
	return (
		<ProfileSection title="Personal information" description="Profile and account information.">
			<ProfileField label="First Name" value={data.firstName} />
			<ProfileField label="Last Name" value={data.lastName} />
			<ProfileField label="Username" value={data.username} />
			<ProfileField label="Gender" value={data.gender} />
			<ProfileField label="Birthday" value={formatDate(data.birthday)} />
			<ProfileField label="Email Address" value={data.email} />
			<ProfileField label="Score" value={data.score} />
			<ProfileField label="Status" value={data.isActive ? 'Active' : 'Inactive'} />
			<ProfileField label="Registered On" value={formatDate(data.createdAt)} />
			{isAdmin && <ProfileField label="Roles" value={data.roles?.join(', ')} />}
			{(isOwner || isAdmin) && (
				<Link href={`/user/${username}/edit-profile`} asChild>
					<Pressable style={StyleSheet.flatten([styles.button, {marginTop: 16}])}>
						<Text style={styles.buttonText}>Edit Profile</Text>
					</Pressable>
				</Link>
			)}
			{isAdmin && (
				<>
					<Pressable
						style={StyleSheet.flatten([styles.secondaryButton, {marginTop: 10}])}
						onPress={() => {
							const RoleForm = () => (
								<EditRolesForm
									userId={data.id}
									username={data.username}
									initialRoles={data.roles ?? []}
									onSaved={refetch}
									isActive={() => formStore.isActive(RoleForm)}
								/>
							);
							formStore.showForm(RoleForm);
						}}
					>
						<Text style={styles.secondaryButtonText}>Edit Roles</Text>
					</Pressable>
				</>
			)}
		</ProfileSection>
	);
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
					<Pressable
						key={role}
						accessibilityRole="checkbox"
						accessibilityState={{checked, disabled: saving}}
						style={roleStyles.option}
						disabled={saving}
						onPress={() => setRoles(current => (current.includes(role) ? current.filter(item => item !== role) : [...current, role]))}
					>
						<Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color="#0088cc" />
						<Text style={roleStyles.text}>{role}</Text>
					</Pressable>
				);
			})}
			<View style={roleStyles.actions}>
				<Pressable style={styles.secondaryButton} disabled={saving} onPress={() => formStore.clearForm()}>
					<Text style={styles.secondaryButtonText}>Cancel</Text>
				</Pressable>
				<Pressable style={styles.button} disabled={saving} onPress={saveRoles}>
					{saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>Save</Text>}
				</Pressable>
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
