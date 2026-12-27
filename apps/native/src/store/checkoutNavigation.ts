import {Platform} from 'react-native';
import {openBrowserAsync} from 'expo-web-browser';

export async function openCheckoutUrl(url: string): Promise<void> {
	if (Platform.OS === 'web') {
		window.location.assign(url);
		return;
	}

	await openBrowserAsync(url);
}
