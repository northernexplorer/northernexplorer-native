import {StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Link} from 'expo-router';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import styles from '~/user/styles';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useApiMutation} from '~/core/useApiMutation';
import {ProfileSection} from '~/user/Profile/components/ProfileSection';

type Props = {
	username: string;
};

const getIconForOS = (os: string) => {
	const name = os.toLowerCase();
	if (name.includes('ios')) return 'logo-apple';
	if (name.includes('android')) return 'logo-android';
	if (name.includes('windows')) return 'logo-windows';
	return 'desktop-outline';
};

const getIconForClient = (client: string) => {
	const name = client.toLowerCase();
	if (name.includes('chrome')) return 'logo-chrome';
	if (name.includes('firefox')) return 'logo-firefox';
	if (name.includes('safari')) return 'compass-outline';
	return 'globe-outline';
};

export function Security({username}: Props) {
	const auth = useAuthentication();
	const {data, loading, refetch} = useApiFetch('user', 'SessionController', 'getByUsername', {
		username,
		refreshToken: auth?.refreshToken || '',
	});
	const {mutate} = useApiMutation('user', 'SessionController', 'deleteById');

	if (loading || !data) return <NESpinner />;

	const handleSubmit = async (sessionId: string) => {
		const response = await mutate({sessionId});
		if (response) {
			await refetch();
		}
	};

	return (
		<>
			<ProfileSection title="Signed-in devices" description="Review recent sessions and revoke access to devices you no longer use.">
				{data.length === 0 ? (
					<Text style={securityStyles.emptyText}>No sessions to display.</Text>
				) : (
					data.map((session, index) => (
						<View key={session.id} style={[securityStyles.session, index < data.length - 1 && securityStyles.sessionDivider]}>
							<View style={[securityStyles.deviceIcon, session.active && securityStyles.activeDeviceIcon]}>
								<Ionicons name={getIconForOS(session.osName)} size={20} color={session.active ? '#00834a' : '#0088cc'} />
								<Ionicons name={getIconForClient(session.clientName)} size={14} color={session.active ? '#00834a' : '#0088cc'} />
							</View>
							<View style={securityStyles.sessionCopy}>
								<View style={securityStyles.sessionTitleRow}>
									<Text style={securityStyles.sessionTitle}>
										{session.osName} · {session.clientName}
									</Text>
									{session.active && <Text style={securityStyles.activeBadge}>ACTIVE</Text>}
								</View>
								<Text style={securityStyles.sessionDates}>
									{new Date(session.firstLoginAt).toLocaleDateString()} to {new Date(session.lastLoginAt).toLocaleDateString()}
								</Text>
								<Text style={securityStyles.ipAddress}>{session.ipAddress}</Text>
							</View>
							{!session.active && (
								<NEButton
									unstyled
									primitive="pressable"
									accessibilityRole="button"
									accessibilityLabel={`Revoke session for ${session.osName} ${session.clientName}`}
									style={({pressed}) => [securityStyles.revokeButton, pressed && securityStyles.pressed]}
									onPress={() => handleSubmit(session.id)}
								>
									<Ionicons name="trash-outline" size={19} color="#c92a2a" />
								</NEButton>
							)}
						</View>
					))
				)}
			</ProfileSection>
			<ProfileSection title="Password" description="Keep your account secure with a unique password.">
				<Link href={`/user/${username}/change-password`} asChild>
					<NEButton unstyled primitive="pressable" style={styles.button}>
						<Text style={styles.buttonText}>Change Password</Text>
					</NEButton>
				</Link>
			</ProfileSection>
		</>
	);
}

const securityStyles = StyleSheet.create({
	emptyText: {
		paddingVertical: 16,
		color: '#6c757d',
		fontSize: 13,
	},
	session: {
		minHeight: 76,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		paddingVertical: 12,
	},
	sessionDivider: {
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#edf0f2',
	},
	deviceIcon: {
		width: 42,
		height: 42,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 12,
		backgroundColor: '#e8f5fb',
	},
	activeDeviceIcon: {
		backgroundColor: '#e8f7ef',
	},
	sessionCopy: {
		flex: 1,
		minWidth: 0,
		gap: 3,
	},
	sessionTitleRow: {
		flexDirection: 'row',
		alignItems: 'center',
		flexWrap: 'wrap',
		gap: 7,
	},
	sessionTitle: {
		color: '#212529',
		fontSize: 13,
		fontWeight: '600',
	},
	activeBadge: {
		paddingHorizontal: 7,
		paddingVertical: 2,
		borderRadius: 10,
		backgroundColor: '#e8f7ef',
		color: '#00834a',
		fontSize: 9,
		fontWeight: '700',
		letterSpacing: 0.4,
	},
	sessionDates: {
		color: '#495057',
		fontSize: 12,
		lineHeight: 17,
	},
	ipAddress: {
		color: '#868e96',
		fontSize: 11,
	},
	revokeButton: {
		width: 38,
		height: 38,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 11,
		backgroundColor: '#fff0f0',
	},
	pressed: {
		opacity: 0.65,
	},
});
