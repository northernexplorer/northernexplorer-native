import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ChangePassword = lazy(() => import('~/user/ChangePassword').then(module => ({default: module.ChangePassword})));

export default function () {
	return <Layout Content={ChangePassword} title="Change Password" displayTitle />;
}
