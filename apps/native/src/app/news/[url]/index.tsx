import {Layout} from '~/layout/Layout';
import {NewsDetails} from '~/system/NewsDetails';

export default function () {
	return <Layout Content={NewsDetails} title="News Details" displayTitle={false} contentOwnsBrowserTitle />;
}
