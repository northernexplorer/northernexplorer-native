import {Entity, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {PointOfInterestListIcon} from '@northernexplorer/types';
import {User} from '../../user/entities/User';

export type PointOfInterestListInput = {
	name: string;
	icon?: PointOfInterestListIcon;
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

	@Property({type: 'text', length: 40})
	icon: PointOfInterestListIcon;

	@Property({type: 'boolean'})
	isDefault: boolean;

	@ManyToOne(() => User, {deleteRule: 'cascade'})
	user: User;

	@Property({type: 'datetime'})
	createdAt = new Date();

	constructor(data: PointOfInterestListInput) {
		this.name = data.name;
		this.icon = data.icon ?? (data.isDefault ? 'star-outline' : 'bookmark-outline');
		this.isDefault = data.isDefault;
		this.user = data.user;
	}
}
