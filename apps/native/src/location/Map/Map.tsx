import React, {useState, useMemo, useRef, useEffect} from 'react';
import {useDispatch} from 'react-redux';
import {useLocalSearchParams} from 'expo-router';
import {BBox, Point, Feature} from 'geojson';
import Supercluster, {AnyProps} from 'supercluster';
import useSupercluster from 'use-supercluster';
import {Spinner} from '@northernexplorer/tools-web';
import {PointOfInterestType, RolesEnum} from '@northernexplorer/types';
import {MapView} from './components/MapView';
import {useApiFetch} from '~/core/useApiFetch';
import {useLocation} from '~/location/state/location/useLocation';
import {useMap} from '~/location/state/map/useMap';
import {usePermissions} from '~/user/state/subscription';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {MapStyleObject, setMeasuring} from '~/location/state/map/mapSlice';

export interface PointOfInterestProperties {
	cluster?: boolean;
	siteId?: string;
	site?: PointOfInterestType;
}

export type PointOfInterestFeature = Feature<Point, PointOfInterestProperties>;

export type SuperclusterItem = PointOfInterestFeature | Supercluster.ClusterFeature<AnyProps>;

export interface MapViewProps {
	baseLayer: MapStyleObject;
	clusters: SuperclusterItem[];
	supercluster: Supercluster<PointOfInterestProperties, Point> | null | undefined;
	selectedSite: PointOfInterestType | null;
	setSelectedSite: React.Dispatch<React.SetStateAction<PointOfInterestType | null>>;
	userMarker: boolean;
	setUserMarker: React.Dispatch<React.SetStateAction<boolean>>;
	coords: {lat: number; lon: number} | null;
	initialLat: number;
	initialLon: number;
	initialZoom: number;
	canAccessRemoteDifficulty: boolean;
	canUseDistanceScale: boolean;
	measuring: boolean;
	savedPointOfInterestIds: Set<string>;
	updateMapCenterAndBounds: (bounds: BBox, zoom: number, center: {lat: number; lon: number}) => void;
}

export function Map() {
	const dispatch = useDispatch();
	const {
		baseLayer,
		selectedPoiTypes,
		visitedFilter,
		minRating,
		minDifficultyIndex,
		maxDifficultyIndex,
		minCostIndex,
		maxCostIndex,
		selectedListIds: storedSelectedListIds,
		listFilterUserId,
		showDrafts,
		clusteringEnabled,
		measuring,
	} = useMap();
	const coords = useLocation();
	const params = useLocalSearchParams<{lat?: string; lon?: string; zoom?: string; selectedId?: string}>();
	const permissions = usePermissions();
	const authentication = useAuthentication();
	const listIds = authentication?.userId && listFilterUserId === authentication.userId ? storedSelectedListIds : [];

	// Permissions
	const canAccessRemoteDifficulty = permissions?.navigation.useRemoteDifficulty ?? false;
	const canUseDistanceScale = permissions?.navigation.useDistanceScale ?? false;
	const canChangeMapStyle = permissions?.navigation.changeMapStyle ?? false;
	const canDisableMapClustering = permissions?.navigation.disableMapClustering ?? false;
	const shouldClusterMarkers = !canDisableMapClustering || clusteringEnabled;
	const isMeasuring = canChangeMapStyle && measuring;
	useEffect(() => {
		if (!canChangeMapStyle && measuring) dispatch(setMeasuring(false));
	}, [canChangeMapStyle, measuring, dispatch]);

	// Center resolution logic
	const paramLat = params.lat ? parseFloat(params.lat) : undefined;
	const paramLon = params.lon ? parseFloat(params.lon) : undefined;
	const initialZoom = params.zoom ? parseFloat(params.zoom) : 10;

	const [initialCoords, setInitialCoords] = useState<{lat: number; lon: number} | null>(() => {
		if (paramLat !== undefined && paramLon !== undefined && !isNaN(paramLat) && !isNaN(paramLon)) {
			return {lat: paramLat, lon: paramLon};
		}
		if (coords) {
			return {lat: coords.lat, lon: coords.lon};
		}
		return null;
	});

	useEffect(() => {
		if (paramLat !== undefined && paramLon !== undefined && !isNaN(paramLat) && !isNaN(paramLon)) {
			setInitialCoords({lat: paramLat, lon: paramLon});
		} else {
			setInitialCoords(prev => {
				if (prev) return prev;
				if (coords) {
					return {lat: coords.lat, lon: coords.lon};
				}
				return null;
			});
		}
	}, [paramLat, paramLon, coords]);

	const initialLat = initialCoords?.lat;
	const initialLon = initialCoords?.lon;

	const [bounds, setBounds] = useState<BBox | undefined>(undefined);
	const [zoom, setZoom] = useState<number>(initialZoom);
	const [selectedSite, setSelectedSite] = useState<PointOfInterestType | null>(null);
	const [userMarker, setUserMarker] = useState<boolean>(false);

	useEffect(() => {
		if (isMeasuring) {
			setSelectedSite(null);
			setUserMarker(false);
		}
	}, [isMeasuring]);

	const [mapCenter, setMapCenter] = useState<{lat: number; lon: number}>({
		lat: initialLat ?? 0,
		lon: initialLon ?? 0,
	});
	const [debouncedMapCenter, setDebouncedMapCenter] = useState<{lat: number; lon: number}>({
		lat: initialLat ?? 0,
		lon: initialLon ?? 0,
	});

	// Keep map center aligned when location updates initially
	const isInitializedRef = useRef<boolean>(false);
	useEffect(() => {
		if (!isInitializedRef.current && initialLat !== undefined && initialLon !== undefined) {
			setMapCenter({lat: initialLat, lon: initialLon});
			setDebouncedMapCenter({lat: initialLat, lon: initialLon});
			isInitializedRef.current = true;
		}
	}, [initialLat, initialLon]);

	// Debounce map center updates for querying
	useEffect(() => {
		if (!isInitializedRef.current) return;
		const timer = setTimeout(() => {
			setDebouncedMapCenter(mapCenter);
		}, 500);

		return () => {
			clearTimeout(timer);
		};
	}, [mapCenter]);

	// Data fetching
	const {data} = useApiFetch(
		'location',
		'PointOfInterestController',
		'getForMap',
		{
			lat: debouncedMapCenter.lat,
			lon: debouncedMapCenter.lon,
			limit: 500,
			selectedPoiTypes,
			visitedFilter,
			minRating,
			minDifficultyIndex,
			maxDifficultyIndex,
			minCostIndex,
			maxCostIndex,
			listIds,
			showDrafts: !!authentication?.roles?.includes(RolesEnum.Admin) && showDrafts,
		},
		{skip: !isInitializedRef.current},
	);
	const {data: savedIds} = useApiFetch('location', 'PointOfInterestController', 'getSavedPointOfInterestIds', {}, {skip: !authentication?.userId});
	const savedPointOfInterestIds = useMemo(() => new Set(savedIds ?? []), [savedIds]);

	const points = useMemo<PointOfInterestFeature[]>(() => {
		if (!data) return [];
		return data.map((site: PointOfInterestType) => ({
			type: 'Feature',
			properties: {cluster: false, siteId: site.id, site},
			geometry: {type: 'Point', coordinates: [site.lon, site.lat]},
		}));
	}, [data]);

	const {clusters, supercluster} = useSupercluster<PointOfInterestProperties, Point>({
		points,
		bounds,
		zoom: shouldClusterMarkers ? zoom : 21,
		options: {radius: 75, maxZoom: 20},
	});

	const updateMapCenterAndBounds = (nextBounds: BBox, nextZoom: number, nextCenter: {lat: number; lon: number}) => {
		setBounds(nextBounds);
		setZoom(nextZoom);
		setMapCenter(nextCenter);
	};

	if (initialLat === undefined || initialLon === undefined) {
		return <Spinner />;
	}

	return (
		<MapView
			baseLayer={baseLayer}
			clusters={clusters as SuperclusterItem[]}
			supercluster={supercluster}
			selectedSite={selectedSite}
			setSelectedSite={setSelectedSite}
			userMarker={userMarker}
			setUserMarker={setUserMarker}
			coords={coords ? {lat: coords.lat, lon: coords.lon} : null}
			initialLat={initialLat}
			initialLon={initialLon}
			initialZoom={initialZoom}
			canAccessRemoteDifficulty={canAccessRemoteDifficulty}
			canUseDistanceScale={canUseDistanceScale}
			measuring={isMeasuring}
			savedPointOfInterestIds={savedPointOfInterestIds}
			updateMapCenterAndBounds={updateMapCenterAndBounds}
		/>
	);
}
