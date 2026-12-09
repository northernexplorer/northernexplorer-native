import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Weather = lazy(() => import('~/environment/Weather').then(module => ({default: module.Weather})));

export default function () {
	return <Layout Content={Weather} title="Weather" displayTitle={false} />;
}
