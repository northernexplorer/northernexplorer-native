import {Collection} from '@mikro-orm/core';
import {Entity, Enum, ManyToOne, OneToMany, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {OrderStatusEnum, PaymentMethod, ShippingAddress} from '@northernexplorer/types';
import {v4} from 'uuid';
import {User} from '../../user/entities/User';
import {OrderItem} from './OrderItem';

@Entity({tableName: 'store_order'})
export class Order {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@ManyToOne(() => User)
	user: User;

	@OneToMany(() => OrderItem, item => item.order)
	items = new Collection<OrderItem>(this);

	@Enum({items: () => OrderStatusEnum, default: OrderStatusEnum.Pending})
	status: OrderStatusEnum = OrderStatusEnum.Pending;

	@Property({type: 'datetime'})
	createdAt = new Date();

	@Property({type: 'json', nullable: true})
	shippingAddress: ShippingAddress | null = null;

	@Property({type: 'string', nullable: true})
	paymentMethod: PaymentMethod | null = null;

	constructor(user: User) {
		this.user = user;
	}
}
