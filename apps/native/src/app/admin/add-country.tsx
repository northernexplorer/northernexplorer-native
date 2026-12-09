import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const CountryAdd = lazy(() => import('~/location/CountryAdd').then(module => ({default: module.CountryAdd})));

export default function () {
	return <Layout Content={CountryAdd} title="Add Country" displayTitle />;
}
