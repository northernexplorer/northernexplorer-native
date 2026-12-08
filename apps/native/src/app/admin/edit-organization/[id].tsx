import {Layout} from '~/layout/Layout';
import {OrganizationEdit} from '~/location/OrganizationEdit';

export default function () {
	return <Layout Content={OrganizationEdit} title="Edit Organization" displayTitle contentOwnsBrowserTitle />;
}
