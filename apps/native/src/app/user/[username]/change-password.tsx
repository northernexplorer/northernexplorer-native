import {Layout} from '~/layout/Layout';
import {ChangePassword} from '~/user/ChangePassword';

export default function () {
	return <Layout Content={ChangePassword} title="Change Password" displayTitle />;
}
