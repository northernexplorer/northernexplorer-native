import {Layout} from '~/layout/Layout';
import {ReportDetails} from '~/system/ReportDetails';

export default function () {
	return <Layout Content={ReportDetails} title="Report Details" displayTitle contentOwnsBrowserTitle />;
}
