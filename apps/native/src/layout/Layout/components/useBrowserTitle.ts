import {useEffect} from 'react';
import {Platform} from 'react-native';

export function useBrowserTitle(title: string | undefined) {
	useEffect(() => {
		if (Platform.OS === 'web' || !title) {
			if (title) {
				document.title = `Northern Explorer - ${title}`;
			} else {
				document.title = `Northern Explorer`;
			}
		}
	}, [title]);
}
