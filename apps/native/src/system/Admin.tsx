import {StyleSheet, useWindowDimensions, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {NESpinner} from '@northernexplorer/ui';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {AdminDashboardSection} from '~/system/components/AdminDashboardSection';
import {AdminDashboardItem} from '~/system/components/AdminDashboardRow';

export function Admin() {
	const router = useRouter();
	const {width} = useWindowDimensions();
	const authentication = useAuthentication();
	const {data, loading} = useApiFetch('system', 'StatusController', 'getOverview', authentication?.roles?.includes(RolesEnum.Admin) ? {} : null);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
	if (loading) return <NESpinner />;

	const draftCount = data?.pointOfInterestsDraft ?? 0;
	const pendingReviewsCount = data?.pendingReviews ?? 0;
	const pendingImagesCount = data?.pendingImages ?? 0;
	const pendingReportsCount = data?.pendingReports ?? 0;
	const pendingSuggestionsCount = data?.pendingSuggestions ?? 0;
	const incompleteOrdersCount = data?.incompleteOrders ?? 0;
	const sections: {title: string; description: string; items: AdminDashboardItem[]}[] = [
		{
			title: 'Review queue',
			description: 'Keep community submissions moving.',
			items: [
				{
					name: 'Suggested Updates',
					description: 'Review proposed changes from the community.',
					icon: 'bulb-outline',
					amount: pendingSuggestionsCount,
					urgent: pendingSuggestionsCount > 0,
					onPress: () => router.push('/admin/suggested-updates'),
				},
				{
					name: 'Draft Sites',
					description: 'Approve or update submitted places.',
					icon: 'document-text-outline',
					amount: draftCount,
					urgent: draftCount > 0,
					onPress: () => router.push('/admin/draft-point-of-interest'),
				},
				{
					name: 'Pending Reviews',
					description: 'Moderate reviews awaiting attention.',
					icon: 'chatbox-ellipses-outline',
					amount: pendingReviewsCount,
					urgent: pendingReviewsCount > 0,
					onPress: () => router.push('/admin/pending-reviews'),
				},
				{
					name: 'Pending Images',
					description: 'Check images submitted for places.',
					icon: 'image-outline',
					amount: pendingImagesCount,
					urgent: pendingImagesCount > 0,
					onPress: () => router.push('/admin/pending-images'),
				},
				{
					name: 'User Reports',
					description: 'Respond to reports from the community.',
					icon: 'flag-outline',
					amount: pendingReportsCount,
					urgent: pendingReportsCount > 0,
					onPress: () => router.push('/admin/reports'),
				},
			],
		},
		{
			title: 'Content',
			description: 'Manage published information and editorial structure.',
			items: [
				{
					name: 'Published Sites',
					description: 'Browse approved points of interest.',
					icon: 'map-outline',
					amount: data?.pointOfInterestsPublished ?? 0,
					onPress: () => router.push('/admin/published-point-of-interest'),
				},
				{
					name: 'Rejected Sites',
					description: 'Review points of interest that were rejected.',
					icon: 'close-circle-outline',
					amount: data?.pointOfInterestsRejected ?? 0,
					onPress: () => router.push('/admin/rejected-point-of-interest'),
				},
				{
					name: 'Manage Articles',
					description: 'Create and edit editorial articles.',
					icon: 'newspaper-outline',
					amount: data?.articles ?? '—',
					onPress: () => router.push('/admin/articles'),
				},
				{
					name: 'Manage Article Categories',
					description: 'Organize articles into categories.',
					icon: 'folder-outline',
					amount: data?.articleCategories ?? '—',
					onPress: () => router.push('/admin/article-categories'),
				},
			],
		},
		{
			title: 'Store',
			description: 'Manage store products, discount codes and orders.',
			items: [
				{
					name: 'Manage Products',
					description: 'Create and edit store products.',
					icon: 'bag-outline',
					onPress: () => router.push('/admin/products'),
				},
				{
					name: 'Manage Discount Codes',
					description: 'View and create discount codes.',
					icon: 'pricetag-outline',
					onPress: () => router.push('/admin/discount-codes'),
				},
				{
					name: 'View Orders',
					description: 'Review store orders.',
					icon: 'receipt-outline',
					amount: incompleteOrdersCount,
					urgent: incompleteOrdersCount > 0,
					onPress: () => router.push('/admin/orders'),
				},
			],
		},
		{
			title: 'People & places',
			description: 'Manage the people and geography in the directory.',
			items: [
				{
					name: 'Registered Users',
					description: 'View and manage user accounts.',
					icon: 'people-outline',
					amount: data?.users ?? 0,
					onPress: () => router.push('/admin/users'),
				},
				{
					name: 'Countries',
					description: 'Manage countries in the directory.',
					icon: 'globe-outline',
					amount: data?.countries ?? 0,
					onPress: () => router.push('/admin/countries'),
				},
				{
					name: 'Regions',
					description: 'Manage regional groupings.',
					icon: 'location-outline',
					amount: data?.regions ?? 0,
					onPress: () => router.push('/admin/regions'),
				},
				{
					name: 'Organizations',
					description: 'Manage directory organizations.',
					icon: 'business-outline',
					amount: data?.organizations ?? 0,
					onPress: () => router.push('/admin/organizations'),
				},
			],
		},
		{
			title: 'System',
			description: 'Tools for troubleshooting and operations.',
			items: [
				{
					name: 'Manage Rates',
					description: 'View and add system rates.',
					icon: 'pricetag-outline',
					onPress: () => router.push('/admin/rates'),
				},
				{
					name: 'Debug Information',
					description: 'Inspect diagnostic information.',
					icon: 'bug-outline',
					onPress: () => router.push('/admin/debug'),
				},
			],
		},
		{
			title: 'Reports',
			description: 'Explore community score rankings.',
			items: [
				{
					name: 'Top Explorers - All Time',
					description: 'Rank users by their current total score.',
					icon: 'trophy-outline',
					onPress: () => router.push({pathname: '/admin/top-explorers', params: {period: 'allTime'}}),
				},
				{
					name: 'Top Explorers - Last 30 days',
					description: 'Rank users by score changes in the last 30 days.',
					icon: 'stats-chart-outline',
					onPress: () => router.push({pathname: '/admin/top-explorers', params: {period: 'last30Days'}}),
				},
				{
					name: 'Top Explorers - Last 90 days',
					description: 'Rank users by score changes in the last 90 days.',
					icon: 'stats-chart-outline',
					onPress: () => router.push({pathname: '/admin/top-explorers', params: {period: 'last90Days'}}),
				},
			],
		},
	];

	return (
		<View style={styles.container}>
			<View style={[styles.sections, width >= 1000 && styles.sectionsWide]}>
				{(width >= 1000 ? [sections.filter((_, index) => index % 2 === 0), sections.filter((_, index) => index % 2 === 1)] : [sections]).map(
					(column, index) => (
						<View key={index} style={styles.column}>
							{column.map(section => (
								<AdminDashboardSection
									key={section.title}
									title={section.title}
									description={section.description}
									items={section.items}
								/>
							))}
						</View>
					),
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		gap: 24,
		paddingBottom: 24,
	},
	sections: {
		gap: 12,
	},
	sectionsWide: {
		flexDirection: 'row',
		alignItems: 'flex-start',
	},
	column: {
		flex: 1,
		gap: 12,
	},
});
