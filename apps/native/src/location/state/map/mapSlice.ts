import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {PointOfInterestTypeEnum, VisitedFilterEnum} from '@northernexplorer/types';
import {baseLayers} from '~/location/Map/baseLayers';
import {COST_OPTIONS} from '~/location/PointOfInterestDetails/components/reviewOptions';
import {serialize, Serialized} from '~/core/serialize';

export interface MapRasterSource {
	type: 'raster';
	tiles: string[];
	tileSize?: number;
	maxzoom?: number;
	minzoom?: number;
	attribution?: string;
}

export interface MapRasterLayer {
	id: string;
	type: 'raster';
	source: string;
	minzoom?: number;
	maxzoom?: number;
}

export interface MapStyleObject {
	version: 8;
	sources: Record<string, MapRasterSource>;
	layers: MapRasterLayer[];
}

export interface MapState {
	baseLayer: Serialized<MapStyleObject>;
	selectedPoiTypes: Serialized<PointOfInterestTypeEnum[]>;
	visitedFilter: VisitedFilterEnum;
	minRating: number | null;
	minDifficultyIndex: number;
	maxDifficultyIndex: number | null;
	minCostIndex: number;
	maxCostIndex: number;
	selectedListIds: string[];
	listFilterUserId: string | null;
	showDrafts: boolean;
	measuring: boolean;
	clusteringEnabled: boolean;
}

const initialState: MapState = {
	baseLayer: baseLayers.standard,
	selectedPoiTypes: [],
	visitedFilter: VisitedFilterEnum.All,
	minRating: null,
	minDifficultyIndex: 0,
	maxDifficultyIndex: null,
	minCostIndex: 0,
	maxCostIndex: COST_OPTIONS.length - 1,
	selectedListIds: [],
	listFilterUserId: null,
	showDrafts: true,
	measuring: false,
	clusteringEnabled: true,
};

export const mapSlice = createSlice({
	name: 'map',
	initialState,
	reducers: {
		setBaseLayer: {
			reducer: (state, action: PayloadAction<Serialized<MapStyleObject>>) => {
				state.baseLayer = action.payload;
			},
			prepare(baseLayer: MapStyleObject) {
				return {payload: serialize(baseLayer)};
			},
		},
		setPoiTypes: {
			reducer: (state, action: PayloadAction<Serialized<PointOfInterestTypeEnum[]>>) => {
				state.selectedPoiTypes = action.payload;
			},
			prepare(poiTypes: PointOfInterestTypeEnum[]) {
				return {payload: serialize(poiTypes)};
			},
		},
		setVisitedFilter: (state, action: PayloadAction<VisitedFilterEnum>) => {
			state.visitedFilter = action.payload;
		},
		setMinRating: (state, action: PayloadAction<number | null>) => {
			state.minRating = action.payload;
		},
		setMinDifficultyLevel: (state, action: PayloadAction<number>) => {
			state.minDifficultyIndex = action.payload;
		},
		setMaxDifficultyLevel: (state, action: PayloadAction<number>) => {
			state.maxDifficultyIndex = action.payload;
		},
		setDifficultyLevel: (state, action: PayloadAction<number>) => {
			state.maxDifficultyIndex = action.payload;
		},
		setMinCostLevel: (state, action: PayloadAction<number>) => {
			state.minCostIndex = action.payload;
		},
		setMaxCostLevel: (state, action: PayloadAction<number>) => {
			state.maxCostIndex = action.payload;
		},
		setSelectedListFilter: {
			reducer: (state, action: PayloadAction<Serialized<{userId: string; listIds: string[]}>>) => {
				state.selectedListIds = action.payload.listIds;
				state.listFilterUserId = action.payload.userId;
			},
			prepare(filter: {userId: string; listIds: string[]}) {
				return {payload: serialize(filter)};
			},
		},
		setCostLevel: (state, action: PayloadAction<number>) => {
			state.maxCostIndex = action.payload;
		},
		setShowDrafts: (state, action: PayloadAction<boolean>) => {
			state.showDrafts = action.payload;
		},
		setMeasuring: (state, action: PayloadAction<boolean>) => {
			state.measuring = action.payload;
		},
		setClusteringEnabled: (state, action: PayloadAction<boolean>) => {
			state.clusteringEnabled = action.payload;
		},
	},
});

export const {
	setBaseLayer,
	setPoiTypes,
	setVisitedFilter,
	setMinRating,
	setMinDifficultyLevel,
	setMaxDifficultyLevel,
	setDifficultyLevel,
	setMinCostLevel,
	setMaxCostLevel,
	setSelectedListFilter,
	setCostLevel,
	setShowDrafts,
	setMeasuring,
	setClusteringEnabled,
} = mapSlice.actions;

export default mapSlice.reducer;
