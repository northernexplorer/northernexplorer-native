import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const Cart = lazy(() => import('~/store/Cart').then(module => ({default: module.Cart})));

export default function CartPage() {
	return <Layout Content={Cart} title="Cart" displayTitle />;
}
