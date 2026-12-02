import {BaseRepository} from '../../core/BaseRepository';
import {PointOfInterestListItem} from '../entities/PointOfInterestListItem';

export class PointOfInterestListItemRepository extends BaseRepository<PointOfInterestListItem> {
	async findItemByPointOfInterestAndList(pointOfInterestId: string, listId: string) {
		return this.findOne({
			pointOfInterest: pointOfInterestId,
			list: listId,
		});
	}

	async findItemsByListId(listId: string) {
		return this.find(
			{
				list: listId,
			},
			{populate: ['pointOfInterest.country', 'pointOfInterest.region', 'user', 'pointOfInterest.image', 'pointOfInterest.name']},
		);
	}

	async findByUserAndPointOfInterest(userId: string, pointOfInterestId: string) {
		return this.find({user: userId, pointOfInterest: pointOfInterestId}, {populate: ['list']});
	}

	async findPointOfInterestIdsByUserId(userId: string) {
		const items = await this.find({user: userId});
		return items.map(item => item.pointOfInterest.id);
	}
}
