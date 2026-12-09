import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Profile = lazy(() => import('~/user/Profile').then(module => ({default: module.Profile})));

export default function () {
	return <Layout Content={Profile} title="Profile" displayTitle={false} contentOwnsBrowserTitle />;
}
