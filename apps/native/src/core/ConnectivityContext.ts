import {createContext, useContext} from 'react';

interface ConnectivityState {
	isOffline: boolean;
	isRequiredAppUpdate: boolean;
}

export const ConnectivityContext = createContext<ConnectivityState | undefined>(undefined);

export const useIsOffline = () => {
	const context = useContext(ConnectivityContext);
	if (context === undefined) {
		throw new Error('useIsOffline must be used within a ConnectivityProvider');
	}
	return context;
};
