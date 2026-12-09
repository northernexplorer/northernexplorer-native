import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ForgotPassword = lazy(() => import('~/user/ForgotPassword').then(module => ({default: module.ForgotPassword})));

export default function () {
	return <Layout Content={ForgotPassword} title="Forgot Password" displayTitle />;
}
