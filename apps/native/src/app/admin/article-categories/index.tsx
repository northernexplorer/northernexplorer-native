import {Layout} from '~/layout/Layout';
import {AdminArticleCategories} from '~/system/AdminArticleCategories';

export default function () {
	return <Layout Content={AdminArticleCategories} title="Manage Article Categories" displayTitle />;
}
