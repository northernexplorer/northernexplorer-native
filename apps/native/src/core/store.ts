import {combineReducers, configureStore, UnknownAction} from '@reduxjs/toolkit';
import {FLUSH, PAUSE, PERSIST, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import locationReducer from '~/location/state/location/locationSlice';
import mapReducer from '~/location/state/map/mapSlice';
import weatherReducer from '~/environment/state/weather/weatherSlice';
import lunarReducer from '~/environment/state/lunar/lunarSlice';
import homeReducer from '~/layout/Home/homeSlice';
import cityReducer from '~/location/state/city/citySlice';
import authenticationReducer, {clearAuthentication} from '~/user/state/authentication/authenticationSlice';
import subscriptionReducer from '~/user/state/subscription/subscriptionSlice';
import avatarReducer from '~/user/state/avatar/avatarSlice';

const appReducer = combineReducers({
	location: locationReducer,
	weather: weatherReducer,
	lunar: lunarReducer,
	home: homeReducer,
	city: cityReducer,
	authentication: authenticationReducer,
	subscription: subscriptionReducer,
	avatar: avatarReducer,
	map: mapReducer,
});

const rootReducer = (state: ReturnType<typeof appReducer> | undefined, action: UnknownAction) => {
	if (action.type === clearAuthentication.type) {
		const resetState = appReducer(undefined, action);
		return {...resetState, location: state?.location ?? resetState.location};
	}
	return appReducer(state, action);
};

const persistConfig = {
	key: 'root',
	storage: AsyncStorage,
	whitelist: ['location', 'city', 'weather', 'lunar', 'home', 'authentication', 'subscription', 'avatar'],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
	reducer: persistedReducer,
	middleware: getDefaultMiddleware =>
		getDefaultMiddleware({
			immutableCheck: {
				warnAfter: 64,
			},
			serializableCheck: {
				ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
			},
		}),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
