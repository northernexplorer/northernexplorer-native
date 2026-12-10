import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const EditProfile = lazy(() => import('~/user/EditProfile').then(module => ({default: module.EditProfile})));

export default function () {
	return <Layout Content={EditProfile} title="Edit Profile" displayTitle />;
}
