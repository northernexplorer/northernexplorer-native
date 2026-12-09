import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Activate = lazy(() => import('~/user/Activate').then(module => ({default: module.Activate})));

export default function () {
	return <Layout Content={Activate} title="Activating your Account" displayTitle />;
}
