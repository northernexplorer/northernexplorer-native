import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const News = lazy(() => import('~/system/News').then(module => ({default: module.News})));

export default function () {
	return <Layout Content={News} title="News" displayTitle />;
}
