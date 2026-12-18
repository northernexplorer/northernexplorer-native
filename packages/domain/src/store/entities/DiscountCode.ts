import {Entity, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {DiscountCodePayload, DiscountKind, DiscountTarget} from '@northernexplorer/types';
import {v4} from 'uuid';

@Entity()
export class DiscountCode {
	@PrimaryKey({type: 'uuid'})
	id: string = v4();

	@Property({type: 'text', unique: true})
	code: string;

	@Property({type: 'text'})
	kind: DiscountKind;

	@Property({type: 'text'})
	target: DiscountTarget;

	@Property({type: 'double'})
	value: number;

	@Property({type: 'integer', nullable: true})
	limit: number | null;

	@Property({type: 'integer', default: 0})
	uses = 0;

	@Property({type: 'integer', version: true})
	version = 1;

	constructor(data: DiscountCodePayload) {
		this.code = data.code;
		this.kind = data.kind;
		this.target = data.target;
		this.value = data.value;
		this.limit = data.limit ?? null;
	}
}
