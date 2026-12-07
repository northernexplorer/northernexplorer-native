import {Layout} from '~/layout/Layout';
import {CountryEdit} from '~/location/CountryEdit';

export default function () {
	return <Layout Content={CountryEdit} title="Edit Country" displayTitle contentOwnsBrowserTitle />;
}
