import {RateType, RateTypeEnum} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Rate} from '../entities/Rate';

export class RateRepository extends BaseRepository<Rate> {
	getEffective(type: RateTypeEnum, now: Date): Promise<Rate | null> {
		return this.findOne({type, effectiveDate: {$lte: now}}, {orderBy: {effectiveDate: 'desc', id: 'asc'}});
	}
	getAll(): Promise<RateType[]> {
		return this.find({}, {orderBy: {effectiveDate: 'desc', id: 'asc'}});
	}
}
