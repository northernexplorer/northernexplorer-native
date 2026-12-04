import {Layout} from '~/layout/Layout';
import {Login} from '~/user/Login';

export default function () {
	return <Layout Content={Login} title="Sign In" displayTitle />;
}
