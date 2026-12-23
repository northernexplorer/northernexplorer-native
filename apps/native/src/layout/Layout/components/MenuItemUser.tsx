import {NEButton} from '@northernexplorer/ui';
import {Link, usePathname} from 'expo-router';
import {StyleSheet, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {styles} from '~/layout/Layout/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useIsLoggedIn} from '~/user/state/authentication/useIsLoggedIn';
import {UserAvatar} from '~/layout/Layout/components/UserAvatar';

export function MenuItemUser() {
	const currentPath = usePathname();
	const isActiveProfile = currentPath.includes('/user');
	const isActiveLogout = currentPath.includes('/logout');
	const authentication = useAuthentication();
	const isLoggedIn = useIsLoggedIn();
	const username = authentication?.username ?? '';
	const profileHref = isLoggedIn ? `/user/${username}` : '/user/login';
	const logoutHref = isLoggedIn ? `/user/${username}/logout` : '/user/logout';

	return (
		<View
			style={{
				flexDirection: 'row',
				alignItems: 'center',
			}}
		>
			{!isLoggedIn && (
				<Link href={profileHref} asChild>
					<NEButton
						unstyled
						primitive="pressable"
						style={StyleSheet.flatten([styles.menuItem, isActiveProfile && !isActiveLogout && styles.activeItem])}
					>
						<Ionicons name="log-in" size={18} color="#d9d9d9" />
					</NEButton>
				</Link>
			)}

			{isLoggedIn && (
				<Link href={profileHref} asChild>
					<NEButton
						unstyled
						primitive="pressable"
						style={StyleSheet.flatten([styles.menuItemAvatar, isActiveProfile && !isActiveLogout && styles.activeItemAvatar])}
					>
						<UserAvatar key={username} size={30} username={username} fetchDetails={false} />
					</NEButton>
				</Link>
			)}
			{isLoggedIn && (
				<Link href={logoutHref} asChild>
					<NEButton unstyled primitive="pressable" style={StyleSheet.flatten([styles.menuItem, isActiveLogout && styles.activeItem])}>
						<Ionicons name="log-out" size={18} color={isActiveLogout ? 'white' : 'rgba(255,100,100,0.6)'} />
					</NEButton>
				</Link>
			)}
		</View>
	);
}
