import {Entity, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {Cart} from './Cart';
import {Product} from './Product';

type CartItemInput = {
	cart: Cart;
	product: Product;
	quantity: number;
};

@Entity()
@Unique({properties: ['cart', 'product']})
export class CartItem {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@ManyToOne(() => Cart, {deleteRule: 'cascade'})
	cart: Cart;

	@ManyToOne(() => Product, {deleteRule: 'cascade'})
	product: Product;

	@Property({type: 'integer'})
	quantity: number;

	constructor(data: CartItemInput) {
		this.cart = data.cart;
		this.product = data.product;
		this.quantity = data.quantity;
	}
}
