import {Layout} from '~/layout/Layout';
import {AdminArticleCategoryCreate} from '~/system/AdminArticleCategoryForm';

export default function () {
	return <Layout Content={AdminArticleCategoryCreate} title="Add Category" displayTitle contentOwnsBrowserTitle />;
}
