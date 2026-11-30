import React, {useEffect, useState} from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import Constants from 'expo-constants';

type Props = {
	position: 'top' | 'bottom';
	code: string | null;
	adUnitId: string | null;
};

type GoogleMobileAds = typeof import('react-native-google-mobile-ads');

let adsReady: GoogleMobileAds | null = null;
let adsReadiness: Promise<GoogleMobileAds | null> | null = null;

function initializeAdsAfterConsent(): Promise<GoogleMobileAds | null> {
	if (adsReady) return Promise.resolve(adsReady);
	if (adsReadiness) return adsReadiness;

	adsReadiness = (async () => {
		const {AdsConsent, default: mobileAds} = await import('react-native-google-mobile-ads');
		const consent = await AdsConsent.gatherConsent();
		if (!consent.canRequestAds) return null;

		await mobileAds().initialize();
		adsReady = {AdsConsent, default: mobileAds} as GoogleMobileAds;
		return adsReady;
	})()
		.catch(() => null)
		.finally(() => {
			adsReadiness = null;
		});

	return adsReadiness;
}

export function ArticleAdsPlacement({position, adUnitId}: Props) {
	const appIds = Constants.expoConfig?.extra?.googleMobileAds as {androidAppId?: string | null; iosAppId?: string | null} | undefined;
	const appId = appIds?.[`${Platform.OS}AppId` as 'androidAppId' | 'iosAppId'];
	const [googleMobileAds, setGoogleMobileAds] = useState<GoogleMobileAds | null>(null);

	useEffect(() => {
		let mounted = true;
		if (!appId || !adUnitId?.trim()) {
			setGoogleMobileAds(null);
			return () => {
				mounted = false;
			};
		}

		void initializeAdsAfterConsent().then(module => {
			if (mounted) setGoogleMobileAds(module);
		});

		return () => {
			mounted = false;
		};
	}, [adUnitId, appId]);

	if (!appId || !adUnitId?.trim() || !googleMobileAds) return null;

	const {BannerAd, BannerAdSize} = googleMobileAds;

	return (
		<View style={[styles.container, position === 'top' ? styles.top : styles.bottom]}>
			<BannerAd unitId={adUnitId} size={BannerAdSize.MEDIUM_RECTANGLE} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {alignItems: 'center', overflow: 'hidden'},
	top: {marginBottom: 12},
	bottom: {marginTop: 12},
});
