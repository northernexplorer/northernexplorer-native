import {DiscountKind, DiscountTarget, Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {DiscountCode} from '../entities/DiscountCode';

type Route<M extends keyof ROUTES['store']['DiscountCodeController']> = RouteDefinition<'store', 'DiscountCodeController'>[M];

export class DiscountCodeController extends BaseController {
	private permissionService = new PermissionService();

	async getAll(params: Params<Route<'getAll'>>, auth?: AuthContext): Promise<Response<Route<'getAll'>>> {
		void params;
		this.permissionService.canAccessAdmin(auth);
		return this.repos.discountCode.getAll();
	}

	async create(params: Params<Route<'create'>>, auth?: AuthContext): Promise<Response<Route<'create'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (!params.code.trim() || params.code !== params.code.trim()) {
			throw new Error('Invalid discount code');
		}
		if (!Object.values(DiscountKind).includes(params.kind) || !Object.values(DiscountTarget).includes(params.target)) {
			throw new Error('Invalid discount kind or target');
		}
		if (!Number.isFinite(params.value) || params.value <= 0 || (params.kind === DiscountKind.Percentage && params.value > 100)) {
			throw new Error('Invalid discount value');
		}
		if (params.limit != null && (!Number.isInteger(params.limit) || params.limit < 1 || params.limit > 2147483647)) {
			throw new Error('Invalid discount limit');
		}
		const discountCode = new DiscountCode({...params, code: params.code.toUpperCase()});
		this.persist(discountCode);
		await this.flush();
		return discountCode;
	}
}
