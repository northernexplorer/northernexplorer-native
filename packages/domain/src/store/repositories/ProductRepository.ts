import {ProductType} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Product} from '../entities/Product';

export class ProductRepository extends BaseRepository<Product> {
	getAll(): Promise<ProductType[]> {
		return this.find(
			{},
			{
				fields: ['id', 'name', 'description', 'price', 'currencyCode', 'imageUrl', 'status', 'inventoryCount'],
				orderBy: {name: 'asc', id: 'asc'},
			},
		);
	}
}
