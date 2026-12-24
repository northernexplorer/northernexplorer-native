import {PropsWithChildren, createContext, useCallback, useContext, useEffect} from 'react';
import {AppState} from 'react-native';
import {useApiFetchOnMount} from '~/core/useApiFetch';

type NotificationStatus = {
	hasUnread: boolean;
	refreshUnreadStatus: () => Promise<void>;
};

const NotificationStatusContext = createContext<NotificationStatus>({
	hasUnread: false,
	refreshUnreadStatus: () => Promise.resolve(),
});

export function NotificationStatusProvider({children, userId}: PropsWithChildren<{userId?: string}>) {
	const {data, refetch} = useApiFetchOnMount('system', 'NotificationController', 'getUnreadStatus', userId ? {} : null, {
		skip: !userId,
	});

	useEffect(() => {
		if (!userId) return;

		let interval: ReturnType<typeof setInterval> | undefined;
		const startPolling = () => {
			if (!interval) interval = setInterval(() => void refetch(), 60_000);
		};
		const stopPolling = () => {
			if (interval) clearInterval(interval);
			interval = undefined;
		};

		if (AppState.currentState === 'active') startPolling();
		const subscription = AppState.addEventListener('change', state => {
			if (state === 'active') {
				void refetch();
				startPolling();
			} else {
				stopPolling();
			}
		});

		return () => {
			stopPolling();
			subscription.remove();
		};
	}, [userId, refetch]);

	const refreshUnreadStatus = useCallback(() => refetch(), [refetch]);

	return (
		<NotificationStatusContext.Provider value={{hasUnread: userId ? (data?.hasUnread ?? false) : false, refreshUnreadStatus}}>
			{children}
		</NotificationStatusContext.Provider>
	);
}

export function useNotificationStatus() {
	return useContext(NotificationStatusContext);
}
