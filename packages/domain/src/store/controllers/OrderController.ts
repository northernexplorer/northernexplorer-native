import {Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';

type Route<M extends keyof ROUTES['store']['OrderController']> = RouteDefinition<'store', 'OrderController'>[M];

export class OrderController extends BaseController {
	private permissionService = new PermissionService();

	async getMine(params: Params<Route<'getMine'>>, auth?: AuthContext): Promise<Response<Route<'getMine'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		return this.repos.order.getForUser(userId);
	}

	async getAll(params: Params<Route<'getAll'>>, auth?: AuthContext): Promise<Response<Route<'getAll'>>> {
		this.permissionService.isLoggedIn(auth);
		this.permissionService.canAccessAdmin(auth);
		return this.repos.order.getAll();
	}

	async updateStatus(params: Params<Route<'updateStatus'>>, auth?: AuthContext): Promise<Response<Route<'updateStatus'>>> {
		this.permissionService.isLoggedIn(auth);
		this.permissionService.canAccessAdmin(auth);
		await this.repos.order.updateStatus(params.id, params.status);
		return {success: true};
	}

	async delete(params: Params<Route<'delete'>>, auth?: AuthContext): Promise<Response<Route<'delete'>>> {
		this.permissionService.isLoggedIn(auth);
		this.permissionService.canAccessAdmin(auth);
		await this.repos.order.deleteById(params.id);
		return {success: true};
	}
}
