import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Compass = lazy(() => import('~/location/Compass').then(module => ({default: module.Compass})));

export default function () {
	return <Layout Content={Compass} title="Compass" displayTitle={false} showOffline />;
}
