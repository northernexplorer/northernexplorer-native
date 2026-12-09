import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Logout = lazy(() => import('~/user/Logout').then(module => ({default: module.Logout})));

export default function () {
	return <Layout Content={Logout} title="Logged Out" displayTitle />;
}
