import React, {useState, useEffect, useRef} from 'react';
import NetInfo from '@react-native-community/netinfo';
import {Platform} from 'react-native';
import {getBuildNumber} from 'react-native-device-info';
import {apiClient} from '~/core/apiClient';
import {ConnectivityContext} from '~/core/ConnectivityContext';

export function ConnectivityProvider({children}: {children: React.ReactNode}) {
	const [isDeviceConnected, setIsDeviceConnected] = useState(true);
	const [isServerReachable, setIsServerReachable] = useState(true);
	const [isRequiredAppUpdate, setIsRequiredAppUpdate] = useState(false);
	const failureCountRef = useRef(0);

	useEffect(() => {
		let wasConnected = true;
		let checking = false;
		const checkServerStatus = async () => {
			if (checking) return;
			checking = true;
			try {
				const response = await apiClient(
					'system',
					'StatusController',
					'getStatus',
					{
						tick: Date.now(),
						iosVersion: Platform.OS === 'ios' ? getBuildNumber() : '',
						androidVersion: Platform.OS === 'android' ? getBuildNumber() : '',
					},
					'GET',
					{anonymous: true},
				);
				const isOnline = String(response.online).toLowerCase() === 'true';
				setIsRequiredAppUpdate(String(response.upgradeRequired).toLowerCase() === 'true');

				if (isOnline) {
					failureCountRef.current = 0;
					setIsServerReachable(true);
				} else {
					failureCountRef.current += 1;
					// Require 3 consecutive failed checks before marking server unreachable to prevent transient blips from unmounting active views
					if (failureCountRef.current >= 3) {
						setIsServerReachable(false);
					}
				}
			} catch {
				failureCountRef.current += 1;
				// Require 3 consecutive failed checks before marking server unreachable to prevent transient blips from unmounting active views
				if (failureCountRef.current >= 3) {
					setIsServerReachable(false);
				}
			} finally {
				checking = false;
			}
		};

		const unsubscribe = NetInfo.addEventListener(state => {
			const connected = (state.isConnected ?? true) && state.isInternetReachable !== false;
			setIsDeviceConnected(connected);
			if (connected && !wasConnected) {
				checkServerStatus();
			}
			wasConnected = connected;
		});

		checkServerStatus();
		const interval = setInterval(checkServerStatus, 10000);

		return () => {
			unsubscribe();
			clearInterval(interval);
		};
	}, []);

	const isOffline = !isDeviceConnected || !isServerReachable;

	return <ConnectivityContext.Provider value={{isOffline, isRequiredAppUpdate}}>{children}</ConnectivityContext.Provider>;
}
