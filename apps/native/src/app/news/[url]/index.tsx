import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const NewsDetails = lazy(() => import('~/system/NewsDetails').then(module => ({default: module.NewsDetails})));

export default function () {
	return <Layout Content={NewsDetails} title="News Details" displayTitle={false} contentOwnsBrowserTitle />;
}
