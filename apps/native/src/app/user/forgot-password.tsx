import {Layout} from '~/layout/Layout';
import {ForgotPassword} from '~/user/ForgotPassword';

export default function () {
	return <Layout Content={ForgotPassword} title="Forgot Password" displayTitle />;
}
