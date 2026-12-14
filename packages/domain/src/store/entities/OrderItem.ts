import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {Order} from './Order';
import {Product} from './Product';

@Entity()
export class OrderItem {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@ManyToOne(() => Order, {deleteRule: 'cascade'})
	order: Order;

	@Property({type: 'uuid'})
	productId: string;

	@Property({type: 'text'})
	name: string;

	@Property({type: 'text'})
	description: string;

	@Property({type: 'numeric'})
	price: string;

	@Property({type: 'string', length: 3})
	currencyCode: string;

	@Property({type: 'text', nullable: true})
	imageUrl: string | null;

	@Property({type: 'integer'})
	quantity: number;

	constructor(order: Order, product: Product, quantity: number) {
		this.order = order;
		this.productId = product.id;
		this.name = product.name;
		this.description = product.description;
		this.price = product.price;
		this.currencyCode = product.currencyCode;
		this.imageUrl = product.imageUrl;
		this.quantity = quantity;
	}
}
