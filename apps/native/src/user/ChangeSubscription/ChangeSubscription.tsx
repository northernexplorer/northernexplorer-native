import {useEffect, useState} from 'react';
import {Linking, Platform, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link, Redirect, router, useLocalSearchParams} from 'expo-router';
import Purchases from 'react-native-purchases';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {formatMoney} from '@northernexplorer/tools';
import {RolesEnum} from '@northernexplorer/types';
import styles from '~/user/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {config} from '~/config';
import {getRevenueCatApiKey} from '~/user/ChangeSubscription/getRevenueCatApiKey';

type RouteParams = {
	username: string;
};

export function ChangeSubscription() {
	const authentication = useAuthentication();
	const {username} = useLocalSearchParams<RouteParams>();
	const isOwner = authentication?.username === username;
	const isAdmin = authentication?.roles?.includes(RolesEnum.Admin) ?? false;
	const [selectedSubscriptionId, setSelectedSubscriptionId] = useState<string>('');
	const [isPurchasing, setIsPurchasing] = useState<boolean>(false);

	const isNativePlatform = Platform.OS === 'android' || Platform.OS === 'ios';

	const {data: subscriptionData, loading: subscriptionLoading} = useApiFetch(
		'user',
		'SubscriptionController',
		'getByUsername',
		{username},
		{skip: !isOwner && !isAdmin},
	);
	const {data, loading} = useApiFetch('user', 'SubscriptionLevelController', 'getSubscriptionLevels', {}, {skip: !isOwner && !isAdmin});
	const {mutate: setSubscriptionLevel, loading: isSettingSubscriptionLevel} = useApiMutation(
		'user',
		'SubscriptionController',
		'setSubscriptionLevel',
	);

	useEffect(() => {
		if (subscriptionData?.subscriptionLevel.id) {
			setSelectedSubscriptionId(subscriptionData.subscriptionLevel.id);
		}
	}, [subscriptionData]);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isOwner && !isAdmin) return <Redirect href={`/user/${username}`} />;
	if (subscriptionLoading || !subscriptionData) return <NESpinner />;

	const canChangeLevelAsAdmin = isAdmin;
	if (!isOwner && !canChangeLevelAsAdmin) return <Redirect href={`/user/${username}?tab=subscription`} />;
	if (loading || !data) return <NESpinner />;

	const currentPlanId = subscriptionData.subscriptionLevel.id;
	const visiblePlans = data.filter(plan => canChangeLevelAsAdmin || plan.enabled);
	const isSelectedPlanAvailable = visiblePlans.some(plan => plan.id === selectedSubscriptionId);

	const configureRevenueCatIfNeeded = async () => {
		const isConfigured = await Purchases.isConfigured();
		if (!isConfigured) {
			const apiKey = getRevenueCatApiKey(Platform.OS, {
				ios: config.REVENUE_IOS_KEY,
				android: config.REVENUE_ANDROID_KEY,
			});

			if (apiKey) {
				Purchases.configure({apiKey});
			} else {
				throw new Error('RevenueCat API key is missing or invalid for this platform.');
			}
		}
	};

	const handleSubmit = async () => {
		if (!isOwner || canChangeLevelAsAdmin || !isNativePlatform) return;

		const selectedPlan = visiblePlans.find(plan => plan.id === selectedSubscriptionId);
		if (!selectedPlan) return;

		setIsPurchasing(true);

		try {
			const isFreeTier = selectedPlan.cost === 0;

			if (isFreeTier) {
				const storeUrl =
					Platform.OS === 'android'
						? 'https://play.google.com/store/account/subscriptions'
						: 'https://apps.apple.com/account/subscriptions';

				alertStore.showAlert({
					message: `To cancel or downgrade your active paid subscription, please manage auto-renew in your ${Platform.OS === 'android' ? 'Google Play' : 'App Store'} settings.`,
					title: 'Subscription Downgrade',
					type: 'success',
					buttons: [
						{
							text: Platform.OS === 'android' ? 'Open Google Play' : 'Open App Store',
							style: 'default',
							onPress: () => Linking.openURL(storeUrl),
						},
						{text: 'Okay', style: 'cancel'},
					],
				});
				setIsPurchasing(false);
				return;
			}

			await configureRevenueCatIfNeeded();
			await Purchases.logIn(username);

			const productId = Platform.OS === 'android' ? selectedPlan.googleProductId : undefined;
			if (productId) {
				const storeProducts = await Purchases.getProducts([productId]);
				const productToPurchase = storeProducts.at(0);

				if (!productToPurchase) {
					alertStore.showAlert({message: 'Could not find product in store.', title: 'Purchase Error', type: 'error'});
					setIsPurchasing(false);
					return;
				}

				await Purchases.purchaseStoreProduct(productToPurchase);

				alertStore.showAlert({message: 'Subscription processed! Access will update shortly.', title: 'Success', type: 'success'});
				router.replace(`/user/${username}`);
				return;
			}
			alertStore.showAlert({message: 'Could not find product ID.', title: 'Purchase Error', type: 'error'});
		} catch (error: unknown) {
			const message = error instanceof Error ? error.message : String(error);
			const isCancelled = typeof error === 'object' && error !== null && 'userCancelled' in error && Boolean(error.userCancelled);
			if (!isCancelled) {
				alertStore.showAlert({message: message || 'An error occurred during transaction.', title: 'Purchase Error', type: 'error'});
			}
		} finally {
			setIsPurchasing(false);
		}
	};

	const handleSetSubscriptionLevel = async () => {
		if (!canChangeLevelAsAdmin || !isSelectedPlanAvailable) return;

		const response = await setSubscriptionLevel({username, subscriptionLevelId: selectedSubscriptionId});
		if (!response?.success) return;

		router.replace(`/user/${username}?tab=subscription`);
	};

	const isCurrentPlanSelected = currentPlanId === selectedSubscriptionId;
	const isSubmitDisabled = canChangeLevelAsAdmin
		? isSettingSubscriptionLevel || !isSelectedPlanAvailable
		: isPurchasing || !isSelectedPlanAvailable || isCurrentPlanSelected || !isNativePlatform;

	return (
		<ScrollView contentContainerStyle={cardStyles.container} keyboardShouldPersistTaps="handled">
			{(isNativePlatform || canChangeLevelAsAdmin) && (
				<Text style={cardStyles.subtitle}>
					{canChangeLevelAsAdmin
						? `Change the subscription level for @${username}.`
						: 'Choose a subscription level that fits your journey.'}
				</Text>
			)}

			{!isNativePlatform && !canChangeLevelAsAdmin && (
				<View style={cardStyles.unsupportedBanner}>
					<Text style={cardStyles.unsupportedBannerText}>
						Subscription management is only available within the Android or iOS mobile apps.
					</Text>
				</View>
			)}

			<View style={cardStyles.cardList}>
				{visiblePlans.map(plan => {
					const isSelected = selectedSubscriptionId === plan.id;
					const isCurrent = currentPlanId === plan.id;

					return (
						<NEButton
							unstyled
							primitive="pressable"
							key={plan.id}
							disabled={!canChangeLevelAsAdmin && (!plan.enabled || !isNativePlatform)}
							style={[
								cardStyles.card,
								!plan.enabled && cardStyles.cardUnavailable,
								isSelected && (plan.enabled ? cardStyles.cardSelected : cardStyles.cardUnavailableSelected),
								!canChangeLevelAsAdmin && (!plan.enabled || !isNativePlatform) && cardStyles.cardDisabled,
							]}
							onPress={() => setSelectedSubscriptionId(plan.id)}
						>
							<View style={cardStyles.cardHeader}>
								<View style={cardStyles.titleBadgeRow}>
									<Text style={cardStyles.planName}>{plan.name}</Text>
									{isCurrent && (
										<View style={cardStyles.currentBadge}>
											<Text style={cardStyles.currentBadgeText}>Current Plan</Text>
										</View>
									)}
									{!plan.enabled && (
										<View style={cardStyles.unavailableBadge}>
											<Text style={cardStyles.unavailableBadgeText}>Not Public</Text>
										</View>
									)}
								</View>
								<View
									style={[
										cardStyles.radioCircle,
										!plan.enabled && cardStyles.radioUnavailable,
										isSelected && (plan.enabled ? cardStyles.radioSelected : cardStyles.radioUnavailableSelected),
									]}
								>
									{isSelected && <View style={[cardStyles.radioInner, !plan.enabled && cardStyles.radioUnavailableInner]} />}
								</View>
							</View>

							<Text style={[cardStyles.planCost, !plan.enabled && cardStyles.planUnavailableCost]}>
								{plan.cost === 0 ? 'Free' : `${formatMoney(plan.cost)} / month`}
							</Text>

							<Text style={cardStyles.planDescription}>{plan.description}</Text>
							<View style={cardStyles.featureList}>
								{plan.features.map(feature => (
									<View key={feature.id} style={cardStyles.featureRow}>
										<Text style={cardStyles.checkmark}>✓</Text>
										<Text style={cardStyles.featureText}>{feature.label}</Text>
									</View>
								))}
							</View>
						</NEButton>
					);
				})}
			</View>

			<NEButton
				unstyled
				primitive="pressable"
				style={[styles.button, isSubmitDisabled && {opacity: 0.6}]}
				onPress={canChangeLevelAsAdmin ? handleSetSubscriptionLevel : handleSubmit}
				disabled={isSubmitDisabled}
			>
				<Text style={styles.buttonText}>
					{canChangeLevelAsAdmin
						? isSettingSubscriptionLevel
							? 'Updating...'
							: 'Update Subscription Level'
						: !isNativePlatform
							? 'Subscriptions Unavailable on Web'
							: isPurchasing
								? 'Processing...'
								: isCurrentPlanSelected
									? 'Current Plan Selected'
									: 'Confirm Subscription'}
				</Text>
			</NEButton>

			<Link href={canChangeLevelAsAdmin ? `/user/${username}?tab=subscription` : `/user/${username}`} asChild>
				<NEButton unstyled primitive="pressable" style={{...styles.secondaryButton, ...cardStyles.cancelButton}} disabled={isPurchasing}>
					<Text style={styles.secondaryButtonText}>Cancel</Text>
				</NEButton>
			</Link>
		</ScrollView>
	);
}

const cardStyles = StyleSheet.create({
	container: {
		padding: 16,
		paddingBottom: 32,
	},
	subtitle: {
		fontSize: 14,
		color: '#666',
		textAlign: 'center',
		marginBottom: 20,
		marginTop: 4,
	},
	unsupportedBanner: {
		backgroundColor: '#fff3cd',
		borderColor: '#ffeeba',
		borderWidth: 1,
		borderRadius: 8,
		padding: 12,
		marginBottom: 16,
	},
	unsupportedBannerText: {
		color: '#856404',
		fontSize: 14,
		textAlign: 'center',
	},
	cardList: {
		gap: 12,
		marginBottom: 24,
	},
	card: {
		backgroundColor: '#fff',
		borderRadius: 12,
		padding: 16,
		borderWidth: 2,
		borderColor: '#e0e0e0',
	},
	cardDisabled: {
		opacity: 0.6,
	},
	cardUnavailable: {
		backgroundColor: '#fff7ed',
		borderColor: '#f29900',
	},
	cardSelected: {
		borderColor: '#0088cc',
		backgroundColor: '#f0f8ff',
	},
	cardUnavailableSelected: {
		borderColor: '#e67700',
		backgroundColor: '#ffedd5',
	},
	cardHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 6,
	},
	titleBadgeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		flexShrink: 1,
	},
	planName: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111',
	},
	currentBadge: {
		backgroundColor: '#e6f4ea',
		paddingHorizontal: 8,
		paddingVertical: 2,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#137333',
	},
	currentBadgeText: {
		fontSize: 11,
		fontWeight: '600',
		color: '#137333',
	},
	unavailableBadge: {
		backgroundColor: '#ffedd5',
		paddingHorizontal: 8,
		paddingVertical: 2,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#e67700',
	},
	unavailableBadgeText: {
		fontSize: 11,
		fontWeight: '600',
		color: '#b45309',
	},
	planCost: {
		fontSize: 16,
		fontWeight: '600',
		color: '#0088cc',
		marginBottom: 6,
	},
	planUnavailableCost: {
		color: '#b45309',
	},
	planDescription: {
		fontSize: 14,
		color: '#555',
		lineHeight: 20,
	},
	radioCircle: {
		height: 22,
		width: 22,
		borderRadius: 11,
		borderWidth: 2,
		borderColor: '#999',
		justifyContent: 'center',
		alignItems: 'center',
	},
	radioSelected: {
		borderColor: '#0088cc',
	},
	radioUnavailable: {
		borderColor: '#f29900',
	},
	radioUnavailableSelected: {
		borderColor: '#e67700',
	},
	radioInner: {
		height: 12,
		width: 12,
		borderRadius: 6,
		backgroundColor: '#0088cc',
	},
	radioUnavailableInner: {
		backgroundColor: '#e67700',
	},
	cancelButton: {
		marginTop: 12,
	},
	featureList: {
		marginTop: 12,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopColor: '#eef2f5',
		gap: 6,
	},
	featureRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	checkmark: {
		fontSize: 14,
		fontWeight: 'bold',
		color: '#137333',
	},
	featureText: {
		fontSize: 13,
		color: '#444',
		flexShrink: 1,
	},
});
