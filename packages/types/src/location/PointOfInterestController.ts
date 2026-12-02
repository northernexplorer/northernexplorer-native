import {GenericResponseType} from '../GenericResponseType';
import {RegionType} from './RegionController';
import {CountryType} from './CountryController';
import {EntranceCostEnum, ReviewRatingEnum, ReviewSummary, SiteConditionEnum, SiteDifficultyEnum} from './ReviewController';
import {OrganizationType} from './OrganizationController';
import {ImageHeaderType, ImageType} from './ImageController';

export enum PublishStatusEnum {
	Published = 'Published',
	Draft = 'Draft',
	Rejected = 'Rejected',
}

export enum RejectionReasonEnum {
	TRESPASSING_REQUIRED = 'TRESPASSING_REQUIRED',
	ECOLOGICALLY_SENSITIVE = 'ECOLOGICALLY_SENSITIVE',
	CLOSED_PERMANENTLY = 'CLOSED_PERMANENTLY',
	DUPLICATE = 'DUPLICATE',
	OUT_OF_SCOPE = 'OUT_OF_SCOPE',
}

export enum PointOfInterestTypeEnum {
	Cave = 'Cave',
	HistoricSite = 'HistoricSite',
	Waterfall = 'Waterfall',
}

export enum VisitedFilterEnum {
	All = 'All',
	Visited = 'Visited',
	Unvisited = 'Unvisited',
}

export type PointOfInterestType = {
	id: string;
	name: string;
	description: string;
	image: ImageHeaderType;
	lat: number;
	lon: number;
	country: CountryType;
	reviews?: ReviewSummary[];
	region: RegionType;
	establishedYear?: number;
	status: PublishStatusEnum;
	type: PointOfInterestTypeEnum[];
	organization: OrganizationType;
	entranceCost?: EntranceCostEnum;
	conditions?: SiteConditionEnum[];
	rating?: ReviewRatingEnum;
	difficulty?: SiteDifficultyEnum;
	images?: ImageType[];
	rejectionReason?: RejectionReasonEnum;
};

export type PointOfInterestSummary = {
	id: string;
	name: string;
	description: string;
	image: ImageHeaderType;
	lat: number;
	lon: number;
	country: CountryType;
	region: RegionType;
	entranceCost?: EntranceCostEnum;
	conditions?: SiteConditionEnum[];
	rating?: ReviewRatingEnum;
	difficulty?: SiteDifficultyEnum;
};

export type PointOfInterestEditType = {
	id: string;
	name: string;
	description: string;
	imageId: string;
	lat: number;
	lon: number;
	countryId: string;
	regionId: string;
	organizationId: string;
	establishedYear?: number;
	status: PublishStatusEnum;
	type: PointOfInterestTypeEnum[];
	rejectionReason?: RejectionReasonEnum;
};

export type PointOfInterestListItemType = {
	id: string;
	pointOfInterest: {
		name: string;
		id: string;
		description: string;
		country: string;
		region: string;
		lat: number;
		lon: number;
		difficulty: SiteDifficultyEnum | undefined;
		rating: ReviewRatingEnum | undefined;
	};
	image: ImageHeaderType;
	user: string;
};

export type PointOfInterestListType = {
	id: string;
	name: string;
	icon: PointOfInterestListIcon;
	isDefault: boolean;
	containsPointOfInterest?: boolean;
};

export const POINT_OF_INTEREST_LIST_ICONS = [
	'bookmark-outline',
	'star-outline',
	'heart-outline',
	'flag-outline',
	'map-outline',
	'trail-sign-outline',
	'camera-outline',
	'compass-outline',
	'leaf-outline',
	'airplane-outline',
	'water-outline',
	'location-outline',
] as const;

export type PointOfInterestListIcon = (typeof POINT_OF_INTEREST_LIST_ICONS)[number];
export type PointOfInterestCreateType = {
	name: string;
	description: string;
	lat: number;
	lon: number;
	countryId: string;
	regionId: string;
	organizationId: string;
	establishedYear?: number;
	status?: PublishStatusEnum;
	type: PointOfInterestTypeEnum[];
	rejectionReason?: RejectionReasonEnum;
};

export type PointOfInterestCreateResponseType = {
	success: boolean;
	countryName: string;
	regionName: string;
	id: string;
	poiName: string;
};

export const PointOfInterestController = {
	getNearby: {
		params: {} as {
			lat: number;
			lon: number;
			limit: number;
			offset?: number;
			selectedPoiTypes?: PointOfInterestTypeEnum[];
			visitedFilter?: VisitedFilterEnum;
			minRating?: number | null;
			minDifficultyIndex?: number | null;
			maxDifficultyIndex?: number | null;
			minCostIndex?: number | null;
			maxCostIndex?: number | null;
			showDrafts?: boolean;
		},
		response: null as unknown as PointOfInterestType[],
	},
	getForMap: {
		params: {} as {
			lat: number;
			lon: number;
			limit: number;
			selectedPoiTypes?: PointOfInterestTypeEnum[];
			visitedFilter?: VisitedFilterEnum;
			minRating?: number | null;
			minDifficultyIndex?: number | null;
			maxDifficultyIndex?: number | null;
			minCostIndex?: number | null;
			maxCostIndex?: number | null;
			listIds?: string[];
			showDrafts?: boolean;
		},
		response: null as unknown as PointOfInterestType[],
	},
	getById: {
		params: {} as {id: string},
		response: null as unknown as PointOfInterestType,
	},
	getPointOfInterestFavorites: {
		params: {} as {listId?: string},
		response: null as unknown as PointOfInterestListItemType[],
	},
	getPointOfInterestLists: {
		params: {} as {pointOfInterestId?: string},
		response: null as unknown as PointOfInterestListType[],
	},
	getSavedPointOfInterestIds: {
		params: {} as Record<string, never>,
		response: null as unknown as string[],
	},
	createPointOfInterestList: {
		params: {} as {name: string; icon?: PointOfInterestListIcon},
		response: null as unknown as PointOfInterestListType,
	},
	updatePointOfInterestList: {
		params: {} as {id: string; name: string; icon?: PointOfInterestListIcon},
		response: null as unknown as PointOfInterestListType,
	},
	deletePointOfInterestList: {
		params: {} as {id: string},
		response: null as unknown as {success: boolean},
	},
	createPointOfInterestFavorite: {
		params: {} as {id: string; listId?: string},
		response: null as unknown as {
			success: boolean;
		},
	},
	unmarkPointOfInterestFavorite: {
		params: {} as {id: string; listId?: string},
		response: null as unknown as {
			success: boolean;
		},
	},
	isPointOfInterestFavorite: {
		params: {} as {id: string},
		response: null as unknown as {
			Favorited: boolean;
		},
	},
	getDrafts: {
		params: {} as {limit?: number; offset?: number},
		response: {} as PointOfInterestType[],
	},
	getDraftsPaginated: {
		params: {} as {limit?: number; offset?: number},
		response: {} as {items: PointOfInterestType[]; totalCount: number},
	},
	getRejected: {
		params: {} as {limit?: number; offset?: number},
		response: {} as PointOfInterestType[],
	},
	getRejectedPaginated: {
		params: {} as {limit?: number; offset?: number},
		response: {} as {items: PointOfInterestType[]; totalCount: number},
	},
	getPublished: {
		params: {} as {limit?: number; offset?: number},
		response: {} as PointOfInterestType[],
	},
	getPublishedPaginated: {
		params: {} as {limit?: number; offset?: number},
		response: {} as {items: PointOfInterestType[]; totalCount: number},
	},
	search: {
		params: {} as {
			query: string;
			limit?: number;
			offset?: number;
			selectedPoiTypes?: PointOfInterestTypeEnum[];
			visitedFilter?: VisitedFilterEnum;
			minRating?: number | null;
			minDifficultyIndex?: number | null;
			maxDifficultyIndex?: number | null;
			minCostIndex?: number | null;
			maxCostIndex?: number | null;
			listIds?: string[];
			showDrafts?: boolean;
		},
		response: null as unknown as PointOfInterestType[],
	},
	getNewest: {
		params: {} as {limit?: number; offset?: number},
		response: null as unknown as PointOfInterestType[],
	},
	edit: {
		params: {} as PointOfInterestEditType,
		response: {} as GenericResponseType,
	},
	create: {
		params: {} as PointOfInterestCreateType,
		response: {} as PointOfInterestCreateResponseType,
	},
};
