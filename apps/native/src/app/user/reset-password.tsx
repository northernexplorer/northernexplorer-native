import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ResetPassword = lazy(() => import('~/user/ResetPassword').then(module => ({default: module.ResetPassword})));

export default function () {
	return <Layout Content={ResetPassword} title="Reset Your Password" displayTitle />;
}
