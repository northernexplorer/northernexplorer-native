import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {User} from '../../user/entities/User';

@Entity({tableName: 'store_order'})
export class Order {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@ManyToOne(() => User)
	user: User;

	@Property({type: 'datetime'})
	createdAt = new Date();

	constructor(user: User) {
		this.user = user;
	}
}
