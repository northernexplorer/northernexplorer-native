import {ProductController} from './ProductController';
import {CartController} from './CartController';
import {OrderController} from './OrderController';

export const store = {ProductController, CartController, OrderController};

export * from './ProductController';
export * from './Cart';
export * from './CartController';
export * from './OrderController';
