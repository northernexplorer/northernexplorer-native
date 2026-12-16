import {Params, RateTypeEnum, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {Rate} from '../entities/Rate';

type Route<M extends keyof ROUTES['system']['RateController']> = RouteDefinition<'system', 'RateController'>[M];

export class RateController extends BaseController {
	private permissionService = new PermissionService();

	async getAll(params: Params<Route<'getAll'>>, auth?: AuthContext): Promise<Response<Route<'getAll'>>> {
		void params;
		this.permissionService.canAccessAdmin(auth);
		return this.repos.rate.getAll();
	}

	async create(params: Params<Route<'create'>>, auth?: AuthContext): Promise<Response<Route<'create'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (!Object.values(RateTypeEnum).includes(params.type)) throw new Error('Invalid rate type.');
		if (!Number.isFinite(params.rate) || params.rate < 0) throw new Error('Invalid rate.');
		const effectiveDate = new Date(params.effectiveDate);
		if (!Number.isFinite(effectiveDate.getTime())) throw new Error('Invalid effective date.');
		const rate = new Rate({...params, effectiveDate});
		this.persist(rate);
		await this.flush();
		return {id: rate.id, type: rate.type, rate: rate.rate, effectiveDate: rate.effectiveDate};
	}
}
