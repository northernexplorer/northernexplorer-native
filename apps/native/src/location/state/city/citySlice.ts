import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {CityType} from '@northernexplorer/types';
import {serialize, Serialized} from '~/core/serialize';

type CityState = {
	data: Serialized<CityType> | null;
	loading: boolean;
	error: string | null;
	lastUpdated: number | null;
};

const initialState: CityState = {
	data: null,
	loading: false,
	error: null,
	lastUpdated: null,
};

const citySlice = createSlice({
	name: 'city',
	initialState,
	reducers: {
		setCity: {
			reducer(state, action: PayloadAction<Serialized<CityType>>) {
				state.data = action.payload;
				state.lastUpdated = Date.now();
				state.error = null;
			},
			prepare(data: CityType) {
				return {payload: serialize(data)};
			},
		},
		setCityLoading(state, action: PayloadAction<boolean>) {
			state.loading = action.payload;
		},
		setCityError(state, action: PayloadAction<string | null>) {
			state.error = action.payload;
		},
		clearCity(state) {
			state.data = null;
			state.loading = false;
			state.error = null;
			state.lastUpdated = null;
		},
	},
});

export const {setCity, setCityLoading, setCityError, clearCity} = citySlice.actions;

export default citySlice.reducer;
