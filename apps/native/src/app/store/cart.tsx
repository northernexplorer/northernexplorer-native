import {lazy} from 'react';
import {Redirect} from 'expo-router';
import {Layout} from '~/layout/Layout';

const Cart = lazy(() => import('~/store/Cart').then(module => ({default: module.Cart})));

export default function CartPage() {
	if (!__DEV__) return <Redirect href="/404" />;
	return <Layout Content={Cart} title="Cart" displayTitle />;
}
