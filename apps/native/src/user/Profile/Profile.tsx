import {Ionicons} from '@expo/vector-icons';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {RolesEnum} from '@northernexplorer/types';
import {FavoritePointsOfInterest} from './components/FavoritesPointsOfInterest';
import styles from '~/user/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileDetails} from '~/user/Profile/components/ProfileDetails';
import {ProfileTimeline} from '~/user/Profile/components/ProfileTimeline';
import {OrderHistory} from '~/user/Profile/components/OrderHistory';
import {Subscription} from '~/user/Profile/components/Subscription';
import {Security} from '~/user/Profile/components/Security';
import {Other} from '~/user/Profile/components/Other';
import {useApiFetch} from '~/core/useApiFetch';
import {UserAvatar} from '~/layout/Layout/components/UserAvatar';
import {getSubscriptionColors} from '~/user/subscriptionColors';

type RouteParams = {
	username: string;
	tab?: 'timeline' | 'details' | 'favorite' | 'subscription' | 'security' | 'other' | 'orders';
};

type ProfileTab = NonNullable<RouteParams['tab']>;

export function Profile() {
	const authentication = useAuthentication();
	const router = useRouter();
	const {username, tab = 'timeline'} = useLocalSearchParams<RouteParams>();
	const {data, loading} = useApiFetch('user', 'UserController', 'getAvatarDetails', {username});
	const isOwner = authentication?.username === username;
	const isAdmin = authentication?.roles?.includes(RolesEnum.Admin) ?? false;
	const canViewSubscription = isOwner || isAdmin;
	const canViewDetails = isOwner || isAdmin;
	const subscriptionColors = getSubscriptionColors(data?.subscriptionLevelName);
	const tabs: {key: ProfileTab; label: string}[] = [
		{key: 'timeline', label: 'Timeline'},
		...(canViewSubscription ? [{key: 'subscription' as const, label: 'Subscription'}] : []),
		...(canViewDetails ? [{key: 'details' as const, label: 'Details'}] : []),
		...(isOwner
			? [
					{key: 'favorite' as const, label: 'Lists'},
					{key: 'orders' as const, label: 'Orders'},
					{key: 'security' as const, label: 'Security'},
					{key: 'other' as const, label: 'Other'},
				]
			: []),
	];
	const activeTab: ProfileTab = tabs.some(availableTab => availableTab.key === tab) ? tab : 'timeline';

	const switchTab = (newTab: ProfileTab) => {
		router.setParams({username, tab: newTab});
	};

	if (loading) return <NESpinner />;

	return (
		<View style={styles.container}>
			<View style={headerStyles.headerContainer}>
				<View style={headerStyles.avatarWrapper}>
					<UserAvatar username={username} size={76} />
				</View>
				<View style={headerStyles.infoContainer}>
					<Text style={headerStyles.eyebrow}>PROFILE</Text>
					<View style={headerStyles.nameRow}>
						<Text style={headerStyles.displayName}>{data?.firstName || username}</Text>
						{data?.subscriptionLevelName && (
							<View style={[headerStyles.badge, subscriptionColors]}>
								<Text style={[headerStyles.badgeText, {color: subscriptionColors.borderColor}]}>{data.subscriptionLevelName}</Text>
							</View>
						)}
					</View>
					<Text style={headerStyles.handleText}>@{username}</Text>
				</View>
				<Ionicons name="person-circle-outline" size={22} color="#0088cc" />
			</View>

			{(isOwner || isAdmin) && (
				<View style={headerStyles.tabsContainer}>
					<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={headerStyles.tabsContent}>
						{tabs.map(profileTab => (
							<NEButton
								unstyled
								primitive="pressable"
								key={profileTab.key}
								accessibilityRole="tab"
								accessibilityState={{selected: activeTab === profileTab.key}}
								style={[headerStyles.tabButton, activeTab === profileTab.key && headerStyles.activeTabButton]}
								onPress={() => switchTab(profileTab.key)}
							>
								<Text style={[headerStyles.tabText, activeTab === profileTab.key && headerStyles.activeTabText]}>
									{profileTab.label}
								</Text>
							</NEButton>
						))}
					</ScrollView>
				</View>
			)}

			{activeTab === 'timeline' && <ProfileTimeline username={username} />}
			{activeTab === 'details' && canViewDetails && <ProfileDetails username={username} />}
			{activeTab === 'favorite' && isOwner && <FavoritePointsOfInterest />}
			{activeTab === 'orders' && isOwner && <OrderHistory key={authentication.userId} />}
			{activeTab === 'subscription' && canViewSubscription && <Subscription username={username} />}
			{activeTab === 'security' && isOwner && <Security username={username} />}
			{activeTab === 'other' && isOwner && <Other username={username} />}
		</View>
	);
}

const headerStyles = StyleSheet.create({
	headerContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14,
		padding: 20,
		borderWidth: 1,
		borderColor: '#dee2e6',
		borderRadius: 16,
		backgroundColor: '#ffffff',
	},
	avatarWrapper: {
		borderRadius: 40,
	},
	infoContainer: {
		flex: 1,
		minWidth: 0,
		justifyContent: 'center',
		gap: 4,
	},
	eyebrow: {
		color: '#0088cc',
		fontSize: 10,
		fontWeight: '700',
		letterSpacing: 1.1,
	},
	nameRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		flexWrap: 'wrap',
	},
	displayName: {
		fontSize: 24,
		fontWeight: '700',
		color: '#212529',
	},
	handleText: {
		fontSize: 14,
		color: '#6c757d',
		fontWeight: '500',
	},
	badge: {
		paddingHorizontal: 8,
		paddingVertical: 3,
		borderRadius: 12,
		borderWidth: 1,
	},
	badgeText: {
		fontSize: 12,
		fontWeight: '600',
	},
	tabsContainer: {
		borderBottomWidth: 1,
		borderBottomColor: '#dee2e6',
	},
	tabsContent: {
		flexDirection: 'row',
		gap: 8,
		paddingVertical: 6,
	},
	tabButton: {
		minHeight: 40,
		justifyContent: 'center',
		paddingHorizontal: 15,
		borderRadius: 20,
		backgroundColor: '#f1f3f5',
	},
	activeTabButton: {
		backgroundColor: '#e8f5fb',
	},
	tabText: {
		color: '#6c757d',
		fontSize: 13,
		fontWeight: '600',
	},
	activeTabText: {
		color: '#0075ad',
	},
});
