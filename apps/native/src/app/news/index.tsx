import {Layout} from '~/layout/Layout';
import {News} from '~/system/News';

export default function () {
	return <Layout Content={News} title="News" displayTitle />;
}
