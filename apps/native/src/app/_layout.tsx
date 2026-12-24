import {Stack} from 'expo-router';
import {Provider} from 'react-redux';
import {PersistGate} from 'redux-persist/integration/react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import Head from 'expo-router/head';
import Constants from 'expo-constants';
import {init} from '@aptabase/react-native';
import {persistor, store} from '~/core/store';
import {AppBootstrap} from '~/layout/Layout/components/Boostrap';
import {ConnectivityProvider} from '~/core/ConnectivityProvider';
import {AlertHandler} from '~/layout/Layout/components/AlertHandler';
import {FormHandler} from '~/layout/Layout/components/FormHandler';
import {LayoutProviders} from '~/layout/Layout/LayoutProviders';
import {config} from '~/config';

if (config.APTABASE_KEY && !__DEV__) {
	init(config.APTABASE_KEY, {
		enableWeb: true,
		appVersion: Constants.expoConfig?.version ?? 'unknown',
	});
}

export default function Layout() {
	return (
		<>
			<Head>
				<meta name="google-adsense-account" content="ca-pub-8374113915951863" />
			</Head>
			<Provider store={store}>
				<ConnectivityProvider>
					<SafeAreaProvider>
						<PersistGate loading={null} persistor={persistor}>
							<AlertHandler>
								<FormHandler>
									<AppBootstrap />
									<LayoutProviders>
										<Stack
											screenOptions={{
												headerShown: false,
											}}
										/>
									</LayoutProviders>
								</FormHandler>
							</AlertHandler>
						</PersistGate>
					</SafeAreaProvider>
				</ConnectivityProvider>
			</Provider>
		</>
	);
}
