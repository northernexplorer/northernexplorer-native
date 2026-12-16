import {Entity, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {StatusEnum} from '@northernexplorer/types';
import {v4} from 'uuid';

export type ProductInput = {
	name: string;
	description: string;
	price: string;
	imageUrl?: string | null;
	status?: StatusEnum;
	inventoryCount?: number;
	weight?: number;
};

@Entity()
export class Product {
	@PrimaryKey({type: 'uuid'})
	id: string = v4();

	@Property({type: 'text'})
	name: string;

	@Property({type: 'text'})
	description: string;

	@Property({type: 'numeric'})
	price: string;

	@Property({type: 'text', nullable: true})
	imageUrl: string | null;

	@Property({type: 'string', default: StatusEnum.ComingSoon})
	status: StatusEnum;

	@Property({type: 'integer', default: 0})
	inventoryCount: number;

	@Property({type: 'double', default: 0})
	weight: number;

	constructor(data: ProductInput) {
		this.name = data.name;
		this.description = data.description;
		this.price = data.price;
		this.imageUrl = data.imageUrl ?? null;
		this.status = data.status ?? StatusEnum.ComingSoon;
		this.inventoryCount = data.inventoryCount ?? 0;
		this.weight = data.weight ?? 0;
	}
}
