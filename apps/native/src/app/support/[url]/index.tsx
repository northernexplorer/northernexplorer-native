import {Layout} from '~/layout/Layout';
import {SupportDetails} from '~/system/SupportDetails';

export default function () {
	return <Layout Content={SupportDetails} title="Support Details" displayTitle={false} contentOwnsBrowserTitle />;
}
