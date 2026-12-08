import {Layout} from '~/layout/Layout';
import {SuggestedUpdateDetails} from '~/location/SuggestedUpdateDetails';

export default function () {
	return <Layout Content={SuggestedUpdateDetails} title="Review Suggested Update" displayTitle contentOwnsBrowserTitle />;
}
