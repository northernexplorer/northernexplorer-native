import {Layout} from '~/layout/Layout';
import {EditProfile} from '~/user/EditProfile';

export default function () {
	return <Layout Content={EditProfile} title="Edit Profile" displayTitle />;
}
