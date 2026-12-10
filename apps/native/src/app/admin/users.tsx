import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AllUsers = lazy(() => import('~/user/AllUsers').then(module => ({default: module.AllUsers})));

export default function () {
	return <Layout Content={AllUsers} title="Users" displayTitle />;
}
