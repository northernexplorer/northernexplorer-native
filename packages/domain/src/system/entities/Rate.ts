import {Entity, Enum, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {RateTypeEnum} from '@northernexplorer/types';
import {v4} from 'uuid';

@Entity()
export class Rate {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@Enum(() => RateTypeEnum)
	type: RateTypeEnum;

	@Property({type: 'double'})
	rate: number;

	@Property({type: 'Date'})
	effectiveDate: Date;

	constructor(data: {type: RateTypeEnum; rate: number; effectiveDate: Date}) {
		this.type = data.type;
		this.rate = data.rate;
		this.effectiveDate = data.effectiveDate;
	}
}
