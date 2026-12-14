import {Params, ProductPayload, ProductType, Response, RouteDefinition, ROUTES, StatusEnum} from '@northernexplorer/types';
import {Repositories} from '../../core/repositories';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {Product} from '../entities/Product';

type Route<M extends keyof ROUTES['store']['ProductController']> = RouteDefinition<'store', 'ProductController'>[M];

export class ProductController extends BaseController {
	private permissionService = new PermissionService();
	constructor(repos: Repositories) {
		super(repos);
	}

	getAll(): Promise<Response<Route<'getAll'>>> {
		return this.repos.product.getAll();
	}

	private validate(params: ProductPayload | null | undefined): ProductPayload {
		if (!params || typeof params.name !== 'string' || !params.name.trim()) throw new Error('Product name is required.');
		if (typeof params.description !== 'string') throw new Error('Product description must be a string.');
		if (typeof params.price !== 'string' || !/^\d+(?:\.\d+)?$/.test(params.price))
			throw new Error('Product price must be a nonnegative decimal.');
		if (typeof params.currencyCode !== 'string' || !/^[A-Z]{3}$/.test(params.currencyCode))
			throw new Error('Currency code must be three uppercase letters.');
		if (params.imageUrl !== null && typeof params.imageUrl !== 'string') throw new Error('Image URL must be a string or null.');
		if (!Object.values(StatusEnum).includes(params.status)) throw new Error('Invalid product status.');
		if (!Number.isInteger(params.inventoryCount) || params.inventoryCount < 0 || params.inventoryCount > 2147483647)
			throw new Error('Inventory count must be between 0 and 2147483647.');
		return {
			name: params.name.trim(),
			description: params.description,
			price: params.price,
			currencyCode: params.currencyCode,
			imageUrl: params.imageUrl,
			status: params.status,
			inventoryCount: params.inventoryCount,
		};
	}

	private format(product: Product): ProductType {
		return {
			id: product.id,
			name: product.name,
			description: product.description,
			price: product.price,
			currencyCode: product.currencyCode,
			imageUrl: product.imageUrl,
			status: product.status,
			inventoryCount: product.inventoryCount,
		};
	}

	async create(params: Params<Route<'create'>>, auth?: AuthContext): Promise<Response<Route<'create'>>> {
		this.permissionService.canAccessAdmin(auth);
		const product = new Product(this.validate(params));
		this.persist(product);
		await this.flush();
		return this.format(product);
	}

	async edit(params: Params<Route<'edit'>>, auth?: AuthContext): Promise<Response<Route<'edit'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (typeof params.id !== 'string' || !params.id.trim()) throw new Error('Product ID is required.');
		const data = this.validate(params);
		const product = await this.repos.product.findOneOrFail({id: params.id.trim()});
		Object.assign(product, data);
		await this.flush();
		return this.format(product);
	}
}
