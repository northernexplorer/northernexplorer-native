import {Layout} from '~/layout/Layout';
import {RegionEdit} from '~/location/RegionEdit';

export default function () {
	return <Layout Content={RegionEdit} title="Edit Region" displayTitle contentOwnsBrowserTitle />;
}
