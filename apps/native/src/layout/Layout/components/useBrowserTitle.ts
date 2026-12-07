import {createContext, createElement, type ReactNode, useCallback, useContext, useEffect, useState} from 'react';
import {Platform} from 'react-native';
import {useFocusEffect, usePathname} from 'expo-router';

const BrowserTitleContext = createContext<((title: string | undefined) => void) | undefined>(undefined);

export function BrowserTitleProvider({title, children}: {title: string; children: ReactNode}) {
	const [pageTitle, setPageTitle] = useState<string>();
	const pathname = usePathname();

	useFocusEffect(
		useCallback(() => {
			if (Platform.OS !== 'web') return;

			const activeTitle = pageTitle || title;
			document.title = activeTitle ? `Northern Explorer - ${activeTitle}` : 'Northern Explorer';
		}, [pageTitle, pathname, title]),
	);

	return createElement(BrowserTitleContext.Provider, {value: setPageTitle}, children);
}

export function useBrowserTitle(title: string | undefined) {
	const setPageTitle = useContext(BrowserTitleContext);
	useEffect(() => {
		setPageTitle?.(title);
		return () => setPageTitle?.(undefined);
	}, [setPageTitle, title]);
}
