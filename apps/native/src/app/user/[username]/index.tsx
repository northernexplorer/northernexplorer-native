import {Layout} from '~/layout/Layout';
import {Profile} from '~/user/Profile';

export default function () {
	return <Layout Content={Profile} title="Profile" displayTitle={false} contentOwnsBrowserTitle />;
}
