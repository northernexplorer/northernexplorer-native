import {Layout} from '~/layout/Layout';
import {AdminArticleCreate} from '~/system/AdminArticleCreate';

export default function () {
	return <Layout Content={AdminArticleCreate} title="Add Article" displayTitle />;
}
