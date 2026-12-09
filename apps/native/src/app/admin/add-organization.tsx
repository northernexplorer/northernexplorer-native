import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const OrganizationAdd = lazy(() => import('~/location/OrganizationAdd').then(module => ({default: module.OrganizationAdd})));

export default function () {
	return <Layout Content={OrganizationAdd} title="Add Organization" displayTitle />;
}
