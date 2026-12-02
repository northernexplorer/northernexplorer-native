import {BaseRepository} from '../../core/BaseRepository';
import {PointOfInterestList} from '../entities/PointOfInterestList';

export class PointOfInterestListRepository extends BaseRepository<PointOfInterestList> {
	async findByUserId(userId: string) {
		return this.find({user: userId}, {orderBy: {createdAt: 'ASC'}});
	}

	async findDefaultByUserId(userId: string) {
		return this.findOne({user: userId, isDefault: true});
	}

	async findOwnedById(id: string, userId: string) {
		return this.findOne({id, user: userId});
	}
}
