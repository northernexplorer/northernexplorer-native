import {RateType} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Rate} from '../entities/Rate';

export class RateRepository extends BaseRepository<Rate> {
	getAll(): Promise<RateType[]> {
		return this.find({}, {orderBy: {effectiveDate: 'desc', id: 'asc'}});
	}
}
