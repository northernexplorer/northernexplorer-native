import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {Spinner} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function Admin() {
	const router = useRouter();
	const authentication = useAuthentication();
	const {data, loading} = useApiFetch('system', 'StatusController', 'getOverview', {});
	const {data: articlesData} = useApiFetch(
		'system',
		'ArticleController',
		'getAllAdminPaginated',
		authentication?.roles?.includes(RolesEnum.Admin) ? {limit: 1, offset: 0} : null,
	);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
	if (loading) return <Spinner />;

	const draftCount = data?.pointOfInterestsDraft ?? 0;
	const pendingReviewsCount = data?.pendingReviews ?? 0;
	const pendingImagesCount = data?.pendingImages ?? 0;
	const pendingReportsCount = data?.pendingReports ?? 0;
	const pendingSuggestionsCount = data?.pendingSuggestions ?? 0;

	return (
		<View style={styles.container}>
			<View style={styles.grid}>
				{/* Suggested Updates Card */}
				<Pressable
					style={({pressed}) => [styles.card, pendingSuggestionsCount > 0 && styles.cardUrgent, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/suggested-updates')}
				>
					{pendingSuggestionsCount > 0 && <View style={styles.badgeDot} />}
					<View style={[styles.iconBadge, {backgroundColor: '#e0f2fe'}]}>
						<Ionicons name="bulb-outline" size={24} color="#0284c7" />
					</View>
					<Text style={styles.statValue}>{pendingSuggestionsCount}</Text>
					<Text style={styles.statLabel}>Suggested Updates</Text>
				</Pressable>

				{/* Draft Sites Card */}
				<Pressable
					style={({pressed}) => [styles.card, draftCount > 0 && styles.cardUrgent, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/draft-point-of-interest')}
				>
					{draftCount > 0 && <View style={styles.badgeDot} />}
					<View style={[styles.iconBadge, {backgroundColor: '#fff3e0'}]}>
						<Ionicons name="document-text-outline" size={24} color="#e65100" />
					</View>
					<Text style={styles.statValue}>{draftCount}</Text>
					<Text style={styles.statLabel}>Draft Sites</Text>
				</Pressable>

				{/* Pending Reviews Card */}
				<Pressable
					style={({pressed}) => [styles.card, pendingReviewsCount > 0 && styles.cardUrgent, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/pending-reviews')}
				>
					{pendingReviewsCount > 0 && <View style={styles.badgeDot} />}
					<View style={[styles.iconBadge, {backgroundColor: '#fef3c7'}]}>
						<Ionicons name="chatbox-ellipses-outline" size={24} color="#d97706" />
					</View>
					<Text style={styles.statValue}>{pendingReviewsCount}</Text>
					<Text style={styles.statLabel}>Pending Reviews</Text>
				</Pressable>

				{/* Pending Images Card */}
				<Pressable
					style={({pressed}) => [styles.card, pendingImagesCount > 0 && styles.cardUrgent, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/pending-images')}
				>
					{pendingImagesCount > 0 && <View style={styles.badgeDot} />}
					<View style={[styles.iconBadge, {backgroundColor: '#f3e5f5'}]}>
						<Ionicons name="image-outline" size={24} color="#7b1fa2" />
					</View>
					<Text style={styles.statValue}>{pendingImagesCount}</Text>
					<Text style={styles.statLabel}>Pending Images</Text>
				</Pressable>

				{/* User Reports Card */}
				<Pressable
					style={({pressed}) => [styles.card, pendingReportsCount > 0 && styles.cardUrgent, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/reports')}
				>
					{pendingReportsCount > 0 && <View style={styles.badgeDot} />}
					<View style={[styles.iconBadge, {backgroundColor: '#fee2e2'}]}>
						<Ionicons name="flag-outline" size={24} color="#dc2626" />
					</View>
					<Text style={styles.statValue}>{pendingReportsCount}</Text>
					<Text style={styles.statLabel}>User Reports</Text>
				</Pressable>

				{/* Published Sites Card */}
				<Pressable
					style={({pressed}) => [styles.card, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/published-point-of-interest')}
				>
					<View style={[styles.iconBadge, {backgroundColor: '#e8f5e9'}]}>
						<Ionicons name="map-outline" size={24} color="#2e7d32" />
					</View>
					<Text style={styles.statValue}>{data?.pointOfInterestsPublished ?? 0}</Text>
					<Text style={styles.statLabel}>Published Sites</Text>
				</Pressable>

				{/* Rejected Sites Card */}
				<Pressable
					style={({pressed}) => [styles.card, pressed && styles.cardPressed]}
					onPress={() => router.push('/admin/rejected-point-of-interest')}
				>
					<View style={[styles.iconBadge, {backgroundColor: '#ffebee'}]}>
						<Ionicons name="close-circle-outline" size={24} color="#c62828" />
					</View>
					<Text style={styles.statValue}>{data?.pointOfInterestsRejected ?? 0}</Text>
					<Text style={styles.statLabel}>Rejected Sites</Text>
				</Pressable>

				{/* Users Card */}
				<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={() => router.push('/admin/users')}>
					<View style={[styles.iconBadge, {backgroundColor: '#e3f2fd'}]}>
						<Ionicons name="people-outline" size={24} color="#1565c0" />
					</View>
					<Text style={styles.statValue}>{data?.users ?? 0}</Text>
					<Text style={styles.statLabel}>Registered Users</Text>
				</Pressable>

				<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={() => router.push('/admin/articles')}>
					<View style={[styles.iconBadge, {backgroundColor: '#e8eaf6'}]}>
						<Ionicons name="newspaper-outline" size={24} color="#3949ab" />
					</View>
					<Text style={styles.statValue}>{articlesData?.totalCount ?? '—'}</Text>
					<Text style={styles.statLabel}>Manage Articles</Text>
				</Pressable>

				{/* Countries Card */}
				<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={() => router.push('/admin/countries')}>
					<View style={[styles.iconBadge, {backgroundColor: '#e0f7fa'}]}>
						<Ionicons name="globe-outline" size={24} color="#00838f" />
					</View>
					<Text style={styles.statValue}>{data?.countries ?? 0}</Text>
					<Text style={styles.statLabel}>Countries</Text>
				</Pressable>

				{/* Regions Card */}
				<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={() => router.push('/admin/regions')}>
					<View style={[styles.iconBadge, {backgroundColor: '#ede7f6'}]}>
						<Ionicons name="location-outline" size={24} color="#512da8" />
					</View>
					<Text style={styles.statValue}>{data?.regions ?? 0}</Text>
					<Text style={styles.statLabel}>Regions</Text>
				</Pressable>

				{/* Organizations Card */}
				<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={() => router.push('/admin/organizations')}>
					<View style={[styles.iconBadge, {backgroundColor: '#fce4ec'}]}>
						<Ionicons name="business-outline" size={24} color="#c2185b" />
					</View>
					<Text style={styles.statValue}>{data?.organizations ?? 0}</Text>
					<Text style={styles.statLabel}>Organizations</Text>
				</Pressable>

				<Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={() => router.push('/admin/debug')}>
					<View style={[styles.iconBadge, {backgroundColor: '#e8eaf6'}]}>
						<Ionicons name="bug-outline" size={24} color="#3949ab" />
					</View>
					<Text style={styles.statLabel}>Debug Information</Text>
				</Pressable>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	grid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 16,
		marginBottom: 24,
	},
	card: {
		flex: 1,
		minWidth: '45%',
		backgroundColor: '#ffffff',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#e9ecef',
		position: 'relative',
		shadowColor: '#000',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.05,
		shadowRadius: 8,
		elevation: 2,
	},
	cardUrgent: {
		borderColor: '#f59e0b',
		borderWidth: 1.5,
		backgroundColor: '#fffcf5',
	},
	badgeDot: {
		position: 'absolute',
		top: 12,
		right: 12,
		width: 10,
		height: 10,
		borderRadius: 5,
		backgroundColor: '#ef4444',
	},
	cardPressed: {
		opacity: 0.7,
		transform: [{scale: 0.98}],
	},
	iconBadge: {
		width: 44,
		height: 44,
		borderRadius: 12,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12,
	},
	statValue: {
		fontSize: 26,
		fontWeight: '700',
		color: '#212529',
	},
	statLabel: {
		fontSize: 13,
		fontWeight: '500',
		color: '#6c757d',
		marginTop: 2,
	},
});
