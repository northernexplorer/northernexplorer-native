import {Entity, Property, PrimaryKey, OneToOne} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {User} from './User';

type UserServiceInput = {
	user: User;
	passwordHash: string;
	passwordCreatedAt?: Date;
};

@Entity()
export class UserService {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@Property({type: 'integer', version: true})
	version = 1;

	@Property({type: 'text'})
	passwordHash: string;

	@Property({type: 'datetime'})
	passwordCreatedAt: Date;

	@OneToOne(() => User, {owner: true, unique: true, deleteRule: 'cascade'})
	user: User;

	constructor(data: UserServiceInput) {
		this.user = data.user;
		this.passwordHash = data.passwordHash;
		this.passwordCreatedAt = data.passwordCreatedAt ?? new Date();
	}
}
