import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Login = lazy(() => import('~/user/Login').then(module => ({default: module.Login})));

export default function () {
	return <Layout Content={Login} title="Sign In" displayTitle />;
}
