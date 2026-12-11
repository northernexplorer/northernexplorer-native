import {Pressable, StyleSheet, Text} from 'react-native';
import {Link} from 'expo-router';
import React from 'react';
import {formatDate, Spinner} from '@northernexplorer/tools-web';
import styles from '~/user/styles';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileField, ProfileSection} from '~/user/Profile/components/ProfileSection';

type Props = {
	username: string;
};

export function ProfileDetails({username}: Props) {
	const authentication = useAuthentication();
	const isOwner = authentication?.username === username;
	const {data, loading} = useApiFetch('user', 'UserController', 'getByUsername', {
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
			{isOwner && (
				<Link href={`/user/${username}/edit-profile`} asChild>
					<Pressable style={StyleSheet.flatten([styles.button, {marginTop: 16}])}>
						<Text style={styles.buttonText}>Edit Profile</Text>
					</Pressable>
				</Link>
			)}
		</ProfileSection>
	);
}
