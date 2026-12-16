import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const OrderDetails = lazy(() => import('~/user/Profile/components/OrderDetails').then(module => ({default: module.OrderDetails})));

export default function () {
	return <Layout Content={OrderDetails} title="Order details" displayTitle />;
}
