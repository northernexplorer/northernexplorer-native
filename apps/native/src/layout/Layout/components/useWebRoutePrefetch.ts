import {useEffect} from 'react';
import {Platform} from 'react-native';
import {Href, useRouter} from 'expo-router';

export function useWebRoutePrefetch(routes: string[]) {
	const router = useRouter();

	useEffect(() => {
		if (Platform.OS !== 'web' || __DEV__) {
			return;
		}

		routes.forEach(route => {
			try {
				router.prefetch(route as Href);
			} catch {
				// Prefetching is best-effort and must not interrupt navigation.
			}
		});
	}, [router, routes]);
}
