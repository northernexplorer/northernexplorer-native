import {StyleSheet, Text} from 'react-native';
import {Link} from 'expo-router';
import {RolesEnum} from '@northernexplorer/types';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {formatDate} from '@northernexplorer/tools';
import {showEditRolesForm} from './EditRolesForm';
import styles from '~/user/styles';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileField, ProfileSection} from '~/user/Profile/components/ProfileSection';
import {formatRoleLabel} from '~/user/roleLabels';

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
	if (loading || !data) return <NESpinner />;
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
			{isAdmin && <ProfileField label="Roles" value={data.roles?.map(formatRoleLabel).join(', ')} />}
			{(isOwner || isAdmin) && (
				<Link href={`/user/${username}/edit-profile`} asChild>
					<NEButton unstyled primitive="pressable" style={StyleSheet.flatten([styles.button, {marginTop: 16}])}>
						<Text style={styles.buttonText}>Edit Profile</Text>
					</NEButton>
				</Link>
			)}
			{isAdmin && (
				<>
					<NEButton
						unstyled
						primitive="pressable"
						style={StyleSheet.flatten([styles.secondaryButton, {marginTop: 10}])}
						onPress={() => showEditRolesForm(data.id, data.username, data.roles ?? [], refetch)}
					>
						<Text style={styles.secondaryButtonText}>Edit Roles</Text>
					</NEButton>
				</>
			)}
		</ProfileSection>
	);
}
