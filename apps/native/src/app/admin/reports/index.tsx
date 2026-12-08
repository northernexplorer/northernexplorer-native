import {Layout} from '~/layout/Layout';
import {AllReports} from '~/system/AllReports';

export default function () {
	return <Layout Content={AllReports} title="Reports Management" displayTitle />;
}
