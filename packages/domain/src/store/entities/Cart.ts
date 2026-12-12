import {Entity, OneToMany, OneToOne, PrimaryKey} from '@mikro-orm/decorators/legacy';
import {Collection} from '@mikro-orm/core';
import {v4} from 'uuid';
import {User} from '../../user/entities/User';
import {CartItem} from './CartItem';

@Entity()
export class Cart {
	@PrimaryKey({type: 'uuid'})
	id: string = v4();

	@OneToOne(() => User, {deleteRule: 'cascade'})
	user: User;

	@OneToMany(() => CartItem, item => item.cart, {orphanRemoval: true})
	items = new Collection<CartItem>(this);

	constructor(data: {user: User}) {
		this.user = data.user;
	}
}
