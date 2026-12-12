import {useCallback, useEffect, useRef, useState} from 'react';
import {GetParams, GetResponse, NonEmptyCategory, ROUTES} from '@northernexplorer/types';
import {useFocusEffect} from 'expo-router';
import {apiClient} from '~/core/apiClient';
import {store} from '~/core/store';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {alertStore} from '~/core/alertStore';
import {useIsOffline} from '~/core/ConnectivityContext';

const apiCache = new Map<string, unknown>();
const anonymousRequests = new Map<string, Promise<unknown>>();
const authenticatedRequests = new WeakMap<object, Map<string, Promise<unknown>>>();

export interface UseApiFetchOptions<TData = unknown, TContext = unknown> {
	skip?: boolean;
	onRequestStart?: () => TContext;
	onSuccess?: (data: TData, requestContext: TContext) => void;
}

export function useApiFetch<C extends NonEmptyCategory, K extends keyof ROUTES[C], M extends keyof ROUTES[C][K], TContext = unknown>(
	category: C,
	controller: K,
	method: M,
	params: GetParams<C, K, M> | null,
	options?: UseApiFetchOptions<GetResponse<C, K, M>, TContext>,
) {
	const skip = Boolean(options?.skip);
	const {isOffline} = useIsOffline();
	const authentication = useAuthentication();

	const isSkipped = skip || params === null;
	const serializedParams = !isSkipped && params ? JSON.stringify(params) : null;
	const cacheKey =
		serializedParams !== null
			? `${category}:${String(controller)}:${String(method)}:${authentication?.userId ?? 'anonymous'}:${serializedParams}`
			: null;

	const cacheKeyRef = useRef(cacheKey);
	cacheKeyRef.current = cacheKey;

	const paramsRef = useRef(params);
	paramsRef.current = params;

	const skipRef = useRef(skip);
	skipRef.current = skip;

	const onRequestStartRef = useRef(options?.onRequestStart);
	onRequestStartRef.current = options?.onRequestStart;

	const onSuccessRef = useRef(options?.onSuccess);
	onSuccessRef.current = options?.onSuccess;

	// Type-safe helper to retrieve cached data without returning 'unknown'
	const getCachedData = useCallback((key: string | null): GetResponse<C, K, M> | null => {
		if (key && apiCache.has(key)) {
			return apiCache.get(key) as GetResponse<C, K, M>;
		}
		return null;
	}, []);

	const [data, setData] = useState<GetResponse<C, K, M> | null>(() => (isSkipped ? null : getCachedData(cacheKey)));
	const [loading, setLoading] = useState<boolean>(() => !isSkipped && !getCachedData(cacheKey));
	const [error, setError] = useState<Error | null>(null);

	// Sync state when cacheKey or skip status changes
	useEffect(() => {
		if (isSkipped) {
			setData(null);
			setLoading(false);
			return;
		}

		const cached = getCachedData(cacheKey);
		if (cached !== null) {
			setData(cached);
			setLoading(false);
		} else if (!cacheKey) {
			setData(null);
			setLoading(false);
		}
	}, [cacheKey, getCachedData, isSkipped]);

	const fetchData = useCallback(
		async (force = false) => {
			const currentCacheKey = cacheKeyRef.current;
			const currentParams = paramsRef.current;
			const requestAuthentication = authentication;
			const isCurrentRequest = () =>
				!skipRef.current &&
				currentCacheKey !== null &&
				cacheKeyRef.current === currentCacheKey &&
				store.getState().authentication.data === requestAuthentication;

			if (currentCacheKey === null || !isCurrentRequest()) return;

			if (isOffline) {
				setLoading(false);
				const cached = getCachedData(currentCacheKey);
				if (cached !== null) {
					setData(cached);
				}
				return;
			}

			if (!currentParams) {
				setLoading(false);
				setData(null);
				return;
			}

			// Only show full loading state on initial load when cache is empty
			if (!currentCacheKey || !apiCache.has(currentCacheKey)) {
				setLoading(true);
			}

			setError(null);

			try {
				const requestContext = onRequestStartRef.current?.();
				let requests = anonymousRequests;
				if (requestAuthentication) {
					requests = authenticatedRequests.get(requestAuthentication) ?? new Map();
					authenticatedRequests.set(requestAuthentication, requests);
				}
				let request = force ? undefined : requests.get(currentCacheKey);
				if (!request) {
					request = apiClient(category, controller, method, currentParams, 'GET');
					if (!force) {
						requests.set(currentCacheKey, request);
						const pendingRequest = request;
						const removeRequest = () => {
							if (requests.get(currentCacheKey) === pendingRequest) requests.delete(currentCacheKey);
						};
						request.then(removeRequest, removeRequest);
					}
				}
				const result = await request;
				if (!isCurrentRequest()) return;

				if (currentCacheKey) {
					apiCache.set(currentCacheKey, result);
				}
				setData(result as GetResponse<C, K, M>);
				onSuccessRef.current?.(result as GetResponse<C, K, M>, requestContext as TContext);
			} catch (err) {
				if (!isCurrentRequest()) return;

				const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : 'Network request failed');
				setError(e);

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

				if (!isNetworkError) {
					const alertType = e.message.includes('Session Expired') ? 'warning' : 'error';
					alertStore.showAlert({message: e.message, type: alertType});
				} else {
					console.log(`Silencing alert for network failure on ${String(method)}. Relying on cache.`);
				}
			} finally {
				if (isCurrentRequest()) setLoading(false);
			}
		},
		[
			category,
			controller,
			method,
			serializedParams,
			skip,
			isOffline,
			authentication?.accessToken,
			authentication?.refreshToken,
			authentication,
			getCachedData,
		],
	);

	useFocusEffect(
		useCallback(() => {
			fetchData();
		}, [fetchData]),
	);

	const refetch = useCallback(() => fetchData(true), [fetchData]);
	return {data, loading, error, refetch};
}
