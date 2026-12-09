import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Contact = lazy(() => import('~/system/Contact').then(module => ({default: module.Contact})));

export default function () {
	return <Layout Content={Contact} title="Contact Us" displayTitle />;
}
