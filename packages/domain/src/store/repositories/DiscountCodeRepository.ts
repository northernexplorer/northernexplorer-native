import {BaseRepository} from '../../core/BaseRepository';
import {DiscountCode} from '../entities/DiscountCode';

export class DiscountCodeRepository extends BaseRepository<DiscountCode> {
	getAll(): Promise<DiscountCode[]> {
		return this.find({}, {orderBy: {code: 'asc'}});
	}
}
