import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Support = lazy(() => import('~/system/Support').then(module => ({default: module.Support})));

export default function () {
	return <Layout Content={Support} title="Support" displayTitle />;
}
