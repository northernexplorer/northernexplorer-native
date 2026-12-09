import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Lunar = lazy(() => import('~/environment/Lunar').then(module => ({default: module.Lunar})));

export default function () {
	return <Layout Content={Lunar} title="Lunar Calendar" displayTitle={false} />;
}
