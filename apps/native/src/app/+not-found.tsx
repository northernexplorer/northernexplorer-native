import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const NotFound = lazy(() => import('~/layout/NotFound').then(module => ({default: module.NotFound})));

export default function NotFoundRoute() {
	return <Layout Content={NotFound} title="Page Not Found" displayTitle={false} />;
}
