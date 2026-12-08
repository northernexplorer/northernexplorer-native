import {Layout} from '~/layout/Layout';
import {AdminArticleCategoryEdit} from '~/system/AdminArticleCategoryForm';

export default function () {
	return <Layout Content={AdminArticleCategoryEdit} title="Edit Category" displayTitle contentOwnsBrowserTitle />;
}
