import {Response, RouteDefinition, ROUTES, Params, RolesEnum} from '@northernexplorer/types';
import {Repositories} from '../../core/repositories';
import {AuthContext} from '../../core/types';
import {BaseController} from '../../core/BaseController';

type Route<M extends keyof ROUTES['user']['SubscriptionLevelController']> = RouteDefinition<'user', 'SubscriptionLevelController'>[M];

export class SubscriptionLevelController extends BaseController {
	constructor(repos: Repositories) {
		super(repos);
	}

	async getSubscriptionLevels(
		_params: Params<Route<'getSubscriptionLevels'>>,
		auth?: AuthContext,
	): Promise<Response<Route<'getSubscriptionLevels'>>> {
		const includeDisabled = auth?.roles?.includes(RolesEnum.Admin) ?? false;
		const subscriptionLevels = await this.repos.subscriptionLevel.getAll(includeDisabled);
		const features = await this.repos.subscriptionFeature.getAll();

		return subscriptionLevels.map(level => {
			const levelFeatures = features.filter(feature => feature.subscriptionLevels.getItems().some(sl => sl.id === level.id));

			return {
				...level,
				features: levelFeatures,
			};
		});
	}
}
