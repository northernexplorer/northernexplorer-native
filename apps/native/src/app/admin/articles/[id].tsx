import {Layout} from '~/layout/Layout';
import {AdminArticleEdit} from '~/system/AdminArticleEdit';

export default function () {
	return <Layout Content={AdminArticleEdit} title="Edit Article" displayTitle contentOwnsBrowserTitle />;
}
