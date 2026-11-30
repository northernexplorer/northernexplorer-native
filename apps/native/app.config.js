module.exports = ({config}) => {
	const androidAppId = process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID?.trim();
	const iosAppId = process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID?.trim();
	const plugins = [...(config.plugins ?? [])];

	if (androidAppId || iosAppId) {
		const pluginOptions = {};
		if (androidAppId) pluginOptions.androidAppId = androidAppId;
		if (iosAppId) pluginOptions.iosAppId = iosAppId;
		plugins.push(['react-native-google-mobile-ads', pluginOptions]);
	}

	return {
		...config,
		plugins,
		extra: {
			...config.extra,
			googleMobileAds: {
				androidAppId: androidAppId || null,
				iosAppId: iosAppId || null,
			},
		},
	};
};
