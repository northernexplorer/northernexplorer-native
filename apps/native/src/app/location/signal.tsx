import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Signal = lazy(() => import('~/location/Signal').then(module => ({default: module.Signal})));

export default function () {
	return <Layout Content={Signal} showOffline title="Signal Report" displayTitle />;
}
