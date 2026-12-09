import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Register = lazy(() => import('~/user/Register').then(module => ({default: module.Register})));

export default function () {
	return <Layout Content={Register} title="Create Account" displayTitle />;
}
