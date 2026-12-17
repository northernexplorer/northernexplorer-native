import {createContext, type ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Platform} from 'react-native';
import {useFocusEffect, usePathname} from 'expo-router';

type BrowserTitleSource = object;
type BrowserTitleContextValue = {
	registerTitle: (source: BrowserTitleSource, title: string) => void;
	clearTitle: (source: BrowserTitleSource) => void;
};

const BrowserTitleContext = createContext<BrowserTitleContextValue | undefined>(undefined);

export function BrowserTitleProvider({title, children}: {title?: string; children: ReactNode}) {
	const pageTitleRef = useRef<{source: BrowserTitleSource; title: string} | undefined>(undefined);
	const [pageTitleVersion, setPageTitleVersion] = useState(0);
	const pathname = usePathname();
	const registerTitle = useCallback((source: BrowserTitleSource, pageTitle: string) => {
		pageTitleRef.current = {source, title: pageTitle};
		setPageTitleVersion(version => version + 1);
	}, []);
	const clearTitle = useCallback((source: BrowserTitleSource) => {
		if (pageTitleRef.current?.source !== source) return;
		pageTitleRef.current = undefined;
		setPageTitleVersion(version => version + 1);
	}, []);
	const contextValue = useMemo(() => ({registerTitle, clearTitle}), [clearTitle, registerTitle]);

	useFocusEffect(
		useCallback(() => {
			if (Platform.OS !== 'web') return;

			const activeTitle = pageTitleRef.current?.title ?? title;
			document.title = activeTitle ? `Northern Explorer - ${activeTitle}` : 'Northern Explorer';
		}, [pageTitleVersion, pathname, title]),
	);

	return <BrowserTitleContext.Provider value={contextValue}>{children}</BrowserTitleContext.Provider>;
}

export function useBrowserTitle(title: string | undefined, fallbackTitle: string) {
	const browserTitleContext = useContext(BrowserTitleContext);
	const source = useRef({}).current;

	useLayoutEffect(() => {
		browserTitleContext?.registerTitle(source, title || fallbackTitle);
	}, [browserTitleContext, fallbackTitle, source, title]);

	useEffect(() => {
		return () => browserTitleContext?.clearTitle(source);
	}, [browserTitleContext, source]);
}

export function getBrowserTitleFromSlug(slug: string | undefined, fallbackTitle: string) {
	if (!slug) return fallbackTitle;

	const title = slug
		.split(/[-_]+/)
		.filter(Boolean)
		.map(word => word.charAt(0).toUpperCase() + word.slice(1))
		.join(' ');

	return title || fallbackTitle;
}
