import {Collection} from '@mikro-orm/core';
import {Entity, ManyToOne, OneToMany, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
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

	@Property({type: 'datetime'})
	createdAt = new Date();

	constructor(user: User) {
		this.user = user;
	}
}
