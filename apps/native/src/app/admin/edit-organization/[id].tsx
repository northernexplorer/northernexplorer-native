import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const OrganizationEdit = lazy(() => import('~/location/OrganizationEdit').then(module => ({default: module.OrganizationEdit})));

export default function () {
	return <Layout Content={OrganizationEdit} title="Edit Organization" displayTitle contentOwnsBrowserTitle />;
}
