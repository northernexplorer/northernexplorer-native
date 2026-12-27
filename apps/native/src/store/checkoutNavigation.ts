import {Linking, Platform} from 'react-native';

export async function openCheckoutUrl(url: string): Promise<void> {
	if (Platform.OS === 'web') {
		window.location.assign(url);
		return;
	}

	await Linking.openURL(url);
}
