import {Entity, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/decorators/legacy';
import {v4} from 'uuid';
import {User} from '../../user';
import {PointOfInterest} from './PointOfInterest';
import {PointOfInterestList} from './PointOfInterestList';

export type PointOfInterestInput = {
	pointOfInterest: PointOfInterest;
	user: User;
	list: PointOfInterestList;
};

@Entity()
@Unique({properties: ['list', 'pointOfInterest']})
export class PointOfInterestListItem {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@ManyToOne(() => PointOfInterest, {deleteRule: 'cascade'})
	pointOfInterest: PointOfInterest;

	@ManyToOne(() => User, {deleteRule: 'cascade'})
	user: User;

	@ManyToOne(() => PointOfInterestList, {deleteRule: 'cascade'})
	list: PointOfInterestList;

	@Property({type: 'datetime'})
	createdAt = new Date();

	constructor(data: PointOfInterestInput) {
		this.pointOfInterest = data.pointOfInterest;
		this.user = data.user;
		this.list = data.list;
	}
}
