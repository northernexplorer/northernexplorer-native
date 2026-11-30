import {useState, useCallback, useEffect, useRef} from 'react';
import {ROUTES, GetParams, GetResponse, NonEmptyCategory} from '@northernexplorer/types';
import {useFocusEffect} from 'expo-router';
import {apiClient} from '~/core/apiClient';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {alertStore} from '~/core/alertStore';
import {useIsOffline} from '~/core/ConnectivityProvider';

const apiCache = new Map<string, unknown>();

export interface UseApiFetchOptions {
	skip?: boolean;
	fresh?: boolean;
	silent?: boolean;
	requestScope?: string;
}

export type ArticleAdsResponse = {
	topCode: string;
	bottomCode: string;
	androidTopAdUnitId: string;
	androidBottomAdUnitId: string;
	iosTopAdUnitId: string;
	iosBottomAdUnitId: string;
} | null;

type UseApiFetchResult<T> = {
	data: T | null;
	loading: boolean;
	error: Error | null;
	refetch: () => Promise<void>;
};

type FetchState<T> = {
	key: string | null;
	data: T | null;
	loading: boolean;
	error: Error | null;
};

export function useApiFetch<TResponse>(
	category: 'system',
	controller: 'ArticleAdsController',
	method: 'getForCategory',
	params: {categoryId: string} | null,
	options?: UseApiFetchOptions,
): UseApiFetchResult<TResponse>;

export function useApiFetch<C extends NonEmptyCategory, K extends keyof ROUTES[C], M extends keyof ROUTES[C][K]>(
	category: C,
	controller: K,
	method: M,
	params: GetParams<C, K, M> | null,
 	options?: UseApiFetchOptions,
): UseApiFetchResult<GetResponse<C, K, M>>;

export function useApiFetch<TResponse = unknown>(
	category: NonEmptyCategory,
	controller: string,
	method: string,
	params: unknown | null,
	options?: UseApiFetchOptions,
): UseApiFetchResult<TResponse> {
	const skip = Boolean(options?.skip);
	const fresh = Boolean(options?.fresh);
	const silent = Boolean(options?.silent);
	const requestScope = options?.requestScope ?? '';
	const {isOffline} = useIsOffline();
	const authentication = useAuthentication();

	const isSkipped = skip || params === null;
	const serializedParams = !isSkipped && params ? JSON.stringify(params) : null;
	const requestKey =
		serializedParams !== null
			? `${category}:${String(controller)}:${String(method)}:${authentication?.userId ?? 'anonymous'}:${serializedParams}:${requestScope}`
			: null;

	const requestKeyRef = useRef(requestKey);
	requestKeyRef.current = requestKey;

	const paramsRef = useRef(params);
	paramsRef.current = params;

	const skipRef = useRef(skip);
	skipRef.current = skip;
	const freshRef = useRef(fresh);
	freshRef.current = fresh;
	const silentRef = useRef(silent);
	silentRef.current = silent;
	const requestIdRef = useRef(0);

	// Type-safe helper to retrieve cached data without returning 'unknown'
	const getCachedData = useCallback((key: string | null): TResponse | null => {
		if (key && apiCache.has(key)) {
			return apiCache.get(key) as TResponse;
		}
		return null;
	}, []);

	const getInitialState = useCallback(
		(key: string | null, shouldSkip: boolean): FetchState<TResponse> => {
			const cached = !fresh && !shouldSkip ? getCachedData(key) : null;
			return {
				key,
				data: cached,
				loading: !shouldSkip && (fresh || cached === null),
				error: null,
			};
		},
		[fresh, getCachedData],
	);
	const [state, setState] = useState<FetchState<TResponse>>(() => getInitialState(requestKey, isSkipped));
	const currentState = state.key === requestKey ? state : getInitialState(requestKey, isSkipped);

	// Sync state when cacheKey or skip status changes
	useEffect(() => {
		if (isSkipped) {
			setState({key: requestKey, data: null, loading: false, error: null});
			return;
		}

		setState(getInitialState(requestKey, false));
	}, [getInitialState, isSkipped, requestKey]);

	const fetchData = useCallback(async () => {
		const currentRequestKey = requestKeyRef.current;
		const requestId = ++requestIdRef.current;
		const isCurrentRequest = (requestId: number) => requestIdRef.current === requestId && requestKeyRef.current === currentRequestKey;

		if (skipRef.current || paramsRef.current === null) {
			setState({key: currentRequestKey, data: null, loading: false, error: null});
			return;
		}

		const currentParams = paramsRef.current;
		const shouldFetchFresh = freshRef.current;
		const cached = shouldFetchFresh ? null : getCachedData(currentRequestKey);

		if (isOffline) {
			setState({key: currentRequestKey, data: cached, loading: false, error: null});
			return;
		}

		setState({key: currentRequestKey, data: shouldFetchFresh ? null : cached, loading: shouldFetchFresh || cached === null, error: null});

		try {
			const requestApi = apiClient as unknown as (
				category: string,
				controller: string,
				method: string,
				params: unknown,
				requestType: 'GET',
			) => Promise<unknown>;
			const result = await requestApi(category, controller, method, currentParams, 'GET');

			if (!isCurrentRequest(requestId)) return;

			if (currentRequestKey && !shouldFetchFresh) {
				apiCache.set(currentRequestKey, result);
			}
			setState({key: currentRequestKey, data: result as TResponse, loading: false, error: null});
		} catch (err) {
			const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : 'Network request failed');
			if (!isCurrentRequest(requestId)) return;
			setState(current => ({
				key: currentRequestKey,
				data: shouldFetchFresh ? null : current.key === currentRequestKey ? current.data : cached,
				loading: false,
				error: e,
			}));

			const msg = e.message.toLowerCase();

			const isNetworkError =
				msg.includes('failed to fetch') ||
				msg.includes('network request failed') ||
				msg.includes('fetch failed') ||
				msg.includes('connectexception') ||
				msg.includes('failed to connect') ||
				msg.includes('connection refused') ||
				msg.includes('networkerror') ||
				msg.includes('load failed');

			if (silentRef.current) return;

			if (!isNetworkError) {
				const alertType = e.message.includes('Session Expired') ? 'warning' : 'error';
				alertStore.showAlert({message: e.message, type: alertType});
			} else {
				console.log(`Silencing alert for network failure on ${String(method)}. Relying on cache.`);
			}
		} finally {
			if (isCurrentRequest(requestId)) {
				setState(current => (current.key === currentRequestKey ? {...current, loading: false} : current));
			}
		}
	}, [
		category,
		controller,
		method,
		serializedParams,
		skip,
		fresh,
		silent,
		requestScope,
		isOffline,
		authentication?.accessToken,
		authentication?.refreshToken,
		authentication,
		getCachedData,
	]);

	useEffect(() => () => {
		requestIdRef.current++;
	}, []);

	useFocusEffect(
		useCallback(() => {
			fetchData();
		}, [fetchData]),
	);

	return {data: currentState.data, loading: currentState.loading, error: currentState.error, refetch: fetchData};
}
