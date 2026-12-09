import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Home = lazy(() => import('~/layout/Home').then(module => ({default: module.Home})));

export default function () {
	return <Layout Content={Home} title="Home" displayTitle={false} home showOffline fullPage />;
}
