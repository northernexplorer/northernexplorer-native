import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {ImageType, PointOfInterestType} from '@northernexplorer/types';

type Serialized<T> = T extends Date
	? string
	: T extends (infer Item)[]
		? Serialized<Item>[]
		: T extends object
			? {[Key in keyof T]: Serialized<T[Key]>}
			: T;

function serialize<T>(value: T): Serialized<T> {
	return JSON.parse(JSON.stringify(value)) as Serialized<T>;
}

export type HomeState = {
	nearbyLocations: Serialized<PointOfInterestType>[] | null;
	newestLocations: Serialized<PointOfInterestType>[] | null;
	topImages: Serialized<ImageType>[] | null;
};

const initialState: HomeState = {
	nearbyLocations: null,
	newestLocations: null,
	topImages: null,
};

const homeSlice = createSlice({
	name: 'home',
	initialState,
	reducers: {
		setNearbyLocations: {
			reducer(state, action: PayloadAction<Serialized<PointOfInterestType>[]>) {
				state.nearbyLocations = action.payload;
			},
			prepare(locations: PointOfInterestType[]) {
				return {payload: serialize(locations)};
			},
		},
		setNewestLocations: {
			reducer(state, action: PayloadAction<Serialized<PointOfInterestType>[]>) {
				state.newestLocations = action.payload;
			},
			prepare(locations: PointOfInterestType[]) {
				return {payload: serialize(locations)};
			},
		},
		setTopImages: {
			reducer(state, action: PayloadAction<Serialized<ImageType>[]>) {
				state.topImages = action.payload;
			},
			prepare(images: ImageType[]) {
				return {payload: serialize(images)};
			},
		},
	},
});

export const {setNearbyLocations, setNewestLocations, setTopImages} = homeSlice.actions;

export function selectHomeData<Fetched, Cached>(fetchedData: Fetched | null | undefined, cachedData: Cached | null): Fetched | Cached | null {
	return fetchedData ?? cachedData;
}

export default homeSlice.reducer;
