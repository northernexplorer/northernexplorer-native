import {lazy} from 'react';
import {useLocalSearchParams} from 'expo-router';
import {Layout} from '~/layout/Layout';

const DestinationList = lazy(() => import('~/location/DestinationList/DestinationList').then(module => ({default: module.DestinationList})));
const DestinationSidebar = lazy(() => import('~/location/DestinationList/DestinationSidebar').then(module => ({default: module.DestinationSidebar})));

export default function DestinationsPage() {
	const params = useLocalSearchParams<{sort?: string}>();
	const title = params.sort === 'newest' ? 'Newest Locations' : 'Nearby Destinations';
	const subtitle = params.sort === 'newest' ? 'Explore recently added places' : 'Explore destinations close to you';

	return <Layout Content={DestinationList} title={title} displayTitle subtitle={subtitle} sidebar={[DestinationSidebar]} />;
}
