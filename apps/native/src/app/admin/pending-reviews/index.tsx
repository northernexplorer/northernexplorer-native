import {Layout} from '~/layout/Layout';
import {PendingReviews} from '~/location/PendingReviews';

export default function () {
	return <Layout Content={PendingReviews} title="Pending Reviews" displayTitle />;
}
