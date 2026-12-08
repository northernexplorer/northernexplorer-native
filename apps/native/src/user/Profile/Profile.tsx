import {Spinner} from '@northernexplorer/tools-web';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import React from 'react';
import {RolesEnum} from '@northernexplorer/types';
import {FavoritePointsOfInterest} from './components/FavoritesPointsOfInterest';
import styles from '~/user/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileDetails} from '~/user/Profile/components/ProfileDetails';
import {ProfileTimeline} from '~/user/Profile/components/ProfileTimeline';
import {Subscription} from '~/user/Profile/components/Subscription';
import {Security} from '~/user/Profile/components/Security';
import {Other} from '~/user/Profile/components/Other';
import {useApiFetch} from '~/core/useApiFetch';
import {UserAvatar} from '~/layout/Layout/components/UserAvatar';
import {getBrowserTitleFromSlug, useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';

type RouteParams = {
	username: string;
	tab?: 'timeline' | 'details' | 'favorite' | 'subscription' | 'security' | 'other';
};

export function Profile() {
	const authentication = useAuthentication();
	const router = useRouter();
	const {username, tab = 'timeline'} = useLocalSearchParams<RouteParams>();
	const {data, loading} = useApiFetch('user', 'UserController', 'getAvatarDetails', {username});
	useBrowserTitle(
		data?.username === username ? `${data.firstName || username}'s Profile` : undefined,
		`${getBrowserTitleFromSlug(username, 'User')}'s Profile`,
	);
	const isOwner = authentication?.username === username;
	const isAdmin = authentication?.roles?.includes(RolesEnum.Admin) ?? false;
	const canViewSubscription = isOwner || isAdmin;
	const canViewDetails = isOwner || isAdmin;
	const activeTab =
		!isOwner &&
		(tab === 'security' || tab === 'other' || (tab === 'details' && !canViewDetails) || (tab === 'subscription' && !canViewSubscription))
			? 'timeline'
			: tab;

	const switchTab = (newTab: 'timeline' | 'details' | 'favorite' | 'subscription' | 'security' | 'other') => {
		router.setParams({username, tab: newTab});
	};

	if (loading) return <Spinner />;

	return (
		<View style={styles.container}>
			{/* Profile Header */}
			<View style={headerStyles.headerContainer}>
				<View style={headerStyles.avatarWrapper}>
					<UserAvatar username={username} size={72} />
				</View>

				<View style={headerStyles.infoContainer}>
					<View style={headerStyles.nameRow}>
						<Text style={headerStyles.displayName}>{data?.firstName || username}</Text>
						{data?.subscriptionLevelName && (
							<View style={headerStyles.badge}>
								<Text style={headerStyles.badgeText}>{data.subscriptionLevelName}</Text>
							</View>
						)}
					</View>

					<Text style={headerStyles.handleText}>@{username}</Text>
				</View>
			</View>

			{/* Navigation Tabs */}
			{(isOwner || isAdmin) && (
				<View style={styles.tabBarContainer}>
					<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarContent}>
						<TouchableOpacity
							style={[styles.tabButton, activeTab === 'timeline' && styles.activeTabButton]}
							onPress={() => switchTab('timeline')}
						>
							<Text style={activeTab === 'timeline' ? styles.activeTabText : styles.tabText}>Timeline</Text>
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.tabButton, activeTab === 'subscription' && styles.activeTabButton]}
							onPress={() => switchTab('subscription')}
						>
							<Text style={activeTab === 'subscription' ? styles.activeTabText : styles.tabText}>Subscription</Text>
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.tabButton, activeTab === 'details' && styles.activeTabButton]}
							onPress={() => switchTab('details')}
						>
							<Text style={activeTab === 'details' ? styles.activeTabText : styles.tabText}>Details</Text>
						</TouchableOpacity>

						{isOwner && (
							<>
								<TouchableOpacity
									style={[styles.tabButton, activeTab === 'favorite' && styles.activeTabButton]}
									onPress={() => switchTab('favorite')}
								>
									<Text style={activeTab === 'favorite' ? styles.activeTabText : styles.tabText}>Lists</Text>
								</TouchableOpacity>
								<TouchableOpacity
									style={[styles.tabButton, activeTab === 'security' && styles.activeTabButton]}
									onPress={() => switchTab('security')}
								>
									<Text style={activeTab === 'security' ? styles.activeTabText : styles.tabText}>Security</Text>
								</TouchableOpacity>
								<TouchableOpacity
									style={[styles.tabButton, activeTab === 'other' && styles.activeTabButton]}
									onPress={() => switchTab('other')}
								>
									<Text style={activeTab === 'other' ? styles.activeTabText : styles.tabText}>Other</Text>
								</TouchableOpacity>
							</>
						)}
					</ScrollView>
				</View>
			)}

			{activeTab === 'timeline' && <ProfileTimeline username={username} />}
			{activeTab === 'details' && canViewDetails && <ProfileDetails username={username} />}
			{activeTab === 'favorite' && <FavoritePointsOfInterest />}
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
		gap: 16,
		paddingBottom: 20,
		borderBottomWidth: 1,
		borderBottomColor: '#f1f5f9',
	},
	avatarWrapper: {
		borderRadius: 40,
	},
	infoContainer: {
		flex: 1,
		justifyContent: 'center',
		gap: 2,
	},
	nameRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		flexWrap: 'wrap',
	},
	displayName: {
		fontSize: 22,
		fontWeight: '700',
		color: '#0f172a',
	},
	handleText: {
		fontSize: 14,
		color: '#64748b',
		fontWeight: '500',
	},
	badge: {
		backgroundColor: '#e0f2fe',
		paddingHorizontal: 8,
		paddingVertical: 3,
		borderRadius: 12,
	},
	badgeText: {
		color: '#0284c7',
		fontSize: 12,
		fontWeight: '600',
	},
});
