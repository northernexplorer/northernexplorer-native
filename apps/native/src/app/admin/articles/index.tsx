import {Layout} from '~/layout/Layout';
import {AdminArticles} from '~/system/AdminArticles';

export default function () {
	return <Layout Content={AdminArticles} title="Manage Articles" displayTitle />;
}
