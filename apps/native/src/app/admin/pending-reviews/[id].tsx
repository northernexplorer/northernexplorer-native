import {Layout} from '~/layout/Layout';
import {PendingReview} from '~/location/PendingReview';

export default function () {
	return <Layout Content={PendingReview} title="Pending Review" displayTitle contentOwnsBrowserTitle />;
}
