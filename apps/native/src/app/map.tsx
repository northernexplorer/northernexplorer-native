import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Map = lazy(() => import('~/location/Map').then(module => ({default: module.Map})));
const MapSidebar = lazy(() => import('~/location/Map').then(module => ({default: module.MapSidebar})));

export default function () {
	return <Layout Content={Map} title="Map" displayTitle={false} fullPage sidebar={[MapSidebar]} disableScroll disableDragToRefresh />;
}
