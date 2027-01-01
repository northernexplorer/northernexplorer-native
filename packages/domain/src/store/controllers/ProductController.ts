import {Params, ProductType, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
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

	private format(product: Product): ProductType {
		return {
			id: product.id,
			name: product.name,
			description: product.description,
			price: product.price,
			imageUrl: product.imageUrl,
			status: product.status,
			inventoryCount: product.inventoryCount,
			weight: product.weight,
		};
	}

	async create(params: Params<Route<'create'>>, auth?: AuthContext): Promise<Response<Route<'create'>>> {
		this.permissionService.canAccessAdmin(auth);
		const product = new Product(params);
		this.persist(product);
		await this.flush();
		return this.format(product);
	}

	async edit(params: Params<Route<'edit'>>, auth?: AuthContext): Promise<Response<Route<'edit'>>> {
		this.permissionService.canAccessAdmin(auth);
		const {id, name, description, price, imageUrl, status, inventoryCount, weight} = params;
		const product = await this.repos.product.findOneOrFail({id});
		Object.assign(product, {name, description, price, imageUrl, status, inventoryCount, weight});
		await this.flush();
		return this.format(product);
	}

	async delete(params: Params<Route<'delete'>>, auth?: AuthContext): Promise<Response<Route<'delete'>>> {
		this.permissionService.canAccessAdmin(auth);
		const product = await this.repos.product.findOneOrFail({id: params.id});
		this.repos.product.remove(product);
		await this.flush();
		return {success: true};
	}
}
