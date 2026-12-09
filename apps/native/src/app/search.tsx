import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Search = lazy(() => import('~/location/Search').then(module => ({default: module.Search})));
const SearchSidebar = lazy(() => import('~/location/Search').then(module => ({default: module.SearchSidebar})));

export default function () {
	return <Layout Content={Search} title="Search Destinations" displayTitle sidebar={[SearchSidebar]} />;
}
