import {Entity, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {User} from '../../user/entities/User';

export type PointOfInterestListInput = {
	name: string;
	isDefault: boolean;
	user: User;
};

@Entity()
@Unique({properties: ['user', 'name']})
export class PointOfInterestList {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@Property({type: 'text', length: 100})
	name: string;

	@Property({type: 'boolean'})
	isDefault: boolean;

	@ManyToOne(() => User, {deleteRule: 'cascade'})
	user: User;

	@Property({type: 'datetime'})
	createdAt = new Date();

	constructor(data: PointOfInterestListInput) {
		this.name = data.name;
		this.isDefault = data.isDefault;
		this.user = data.user;
	}
}
