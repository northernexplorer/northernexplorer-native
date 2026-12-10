import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const CountryEdit = lazy(() => import('~/location/CountryEdit').then(module => ({default: module.CountryEdit})));

export default function () {
	return <Layout Content={CountryEdit} title="Edit Country" displayTitle contentOwnsBrowserTitle />;
}
