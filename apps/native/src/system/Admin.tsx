import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {Spinner, StatComponent} from '@northernexplorer/tools-web';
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
	const {data: categories} = useApiFetch(
		'system',
		'ArticleController',
		'getAdminCategories',
		authentication?.roles?.includes(RolesEnum.Admin) ? {} : null,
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
				<StatComponent
					name="Suggested Updates"
					icon="bulb-outline"
					amount={pendingSuggestionsCount}
					iconBackgroundColor="#e0f2fe"
					iconColor="#0284c7"
					onPress={() => router.push('/admin/suggested-updates')}
					urgent={pendingSuggestionsCount > 0}
				/>
				<StatComponent
					name="Draft Sites"
					icon="document-text-outline"
					amount={draftCount}
					iconBackgroundColor="#fff3e0"
					iconColor="#e65100"
					onPress={() => router.push('/admin/draft-point-of-interest')}
					urgent={draftCount > 0}
				/>
				<StatComponent
					name="Pending Reviews"
					icon="chatbox-ellipses-outline"
					amount={pendingReviewsCount}
					iconBackgroundColor="#fef3c7"
					iconColor="#d97706"
					onPress={() => router.push('/admin/pending-reviews')}
					urgent={pendingReviewsCount > 0}
				/>
				<StatComponent
					name="Pending Images"
					icon="image-outline"
					amount={pendingImagesCount}
					iconBackgroundColor="#f3e5f5"
					iconColor="#7b1fa2"
					onPress={() => router.push('/admin/pending-images')}
					urgent={pendingImagesCount > 0}
				/>
				<StatComponent
					name="User Reports"
					icon="flag-outline"
					amount={pendingReportsCount}
					iconBackgroundColor="#fee2e2"
					iconColor="#dc2626"
					onPress={() => router.push('/admin/reports')}
					urgent={pendingReportsCount > 0}
				/>
				<StatComponent
					name="Published Sites"
					icon="map-outline"
					amount={data?.pointOfInterestsPublished ?? 0}
					iconBackgroundColor="#e8f5e9"
					iconColor="#2e7d32"
					onPress={() => router.push('/admin/published-point-of-interest')}
				/>
				<StatComponent
					name="Rejected Sites"
					icon="close-circle-outline"
					amount={data?.pointOfInterestsRejected ?? 0}
					iconBackgroundColor="#ffebee"
					iconColor="#c62828"
					onPress={() => router.push('/admin/rejected-point-of-interest')}
				/>
				<StatComponent
					name="Registered Users"
					icon="people-outline"
					amount={data?.users ?? 0}
					iconBackgroundColor="#e3f2fd"
					iconColor="#1565c0"
					onPress={() => router.push('/admin/users')}
				/>
				<StatComponent
					name="Manage Articles"
					icon="newspaper-outline"
					amount={articlesData?.totalCount ?? '—'}
					iconBackgroundColor="#e8eaf6"
					iconColor="#3949ab"
					onPress={() => router.push('/admin/articles')}
				/>
				<StatComponent
					name="Manage Article Categories"
					icon="folder-outline"
					amount={categories?.filter(category => category.categoryPath.length > 1).length ?? '—'}
					iconBackgroundColor="#e8eaf6"
					iconColor="#3949ab"
					onPress={() => router.push('/admin/article-categories')}
				/>
				<StatComponent
					name="Countries"
					icon="globe-outline"
					amount={data?.countries ?? 0}
					iconBackgroundColor="#e0f7fa"
					iconColor="#00838f"
					onPress={() => router.push('/admin/countries')}
				/>
				<StatComponent
					name="Regions"
					icon="location-outline"
					amount={data?.regions ?? 0}
					iconBackgroundColor="#ede7f6"
					iconColor="#512da8"
					onPress={() => router.push('/admin/regions')}
				/>
				<StatComponent
					name="Organizations"
					icon="business-outline"
					amount={data?.organizations ?? 0}
					iconBackgroundColor="#fce4ec"
					iconColor="#c2185b"
					onPress={() => router.push('/admin/organizations')}
				/>
				<StatComponent
					name="Debug Information"
					icon="bug-outline"
					iconBackgroundColor="#e8eaf6"
					iconColor="#3949ab"
					onPress={() => router.push('/admin/debug')}
				/>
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
});
