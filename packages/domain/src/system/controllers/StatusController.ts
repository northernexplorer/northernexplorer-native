import {
	ImageStatusEnum,
	OrderStatusEnum,
	Params,
	PublishStatusEnum,
	ReportStatusEnum,
	Response,
	ReviewStatusEnum,
	RouteDefinition,
	ROUTES,
	SuggestionStatusEnum,
} from '@northernexplorer/types';
import {Repositories} from '../../core/repositories';
import {BaseController} from '../../core/BaseController';
import {getDomainConfig} from '../../config';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';

type Route<M extends keyof ROUTES['system']['StatusController']> = RouteDefinition<'system', 'StatusController'>[M];

export class StatusController extends BaseController {
	private permissionService = new PermissionService();

	constructor(repos: Repositories) {
		super(repos);
	}

	public getStatus(params: Params<Route<'getStatus'>>): Response<Route<'getStatus'>> {
		let upgradeRequired = false;

		if (params.androidVersion && getDomainConfig().REQUIRED_ANDROID_VERSION) {
			if (parseInt(params.androidVersion, 10) < Number(getDomainConfig().REQUIRED_ANDROID_VERSION)) {
				upgradeRequired = true;
			}
		}

		if (params.iosVersion && getDomainConfig().REQUIRED_IOS_VERSION) {
			if (parseInt(params.iosVersion, 10) < Number(getDomainConfig().REQUIRED_IOS_VERSION)) {
				upgradeRequired = true;
			}
		}

		return {online: true, upgradeRequired};
	}

	async getOverview(params: Params<Route<'getOverview'>>, auth?: AuthContext): Promise<Response<Route<'getOverview'>>> {
		this.permissionService.canAccessAdmin(auth);

		const users = await this.repos.user.count({});
		const pointOfInterestsPublished = await this.repos.pointOfInterest.count({status: PublishStatusEnum.Published});
		const pointOfInterestsDraft = await this.repos.pointOfInterest.count({status: PublishStatusEnum.Draft});
		const pointOfInterestsRejected = await this.repos.pointOfInterest.count({status: PublishStatusEnum.Rejected});
		const pendingReviews = await this.repos.review.count({status: ReviewStatusEnum.Pending});
		const pendingImages = await this.repos.image.count({status: ImageStatusEnum.Pending});
		const pendingReports = await this.repos.report.count({status: ReportStatusEnum.Pending});
		const pendingSuggestions = await this.repos.pointOfInterestSuggestion.count({status: SuggestionStatusEnum.Pending});
		const incompleteOrders = await this.repos.order.count({status: {$ne: OrderStatusEnum.Delivered}});
		const countries = await this.repos.country.count({});
		const regions = await this.repos.region.count({});
		const organizations = await this.repos.organization.count({});
		const articles = await this.repos.article.count({});
		const articleCategories = await this.repos.articleCategory.count({});
		return {
			users,
			pointOfInterestsPublished,
			pointOfInterestsDraft,
			pointOfInterestsRejected,
			pendingReviews,
			pendingImages,
			pendingReports,
			pendingSuggestions,
			incompleteOrders,
			countries,
			regions,
			organizations,
			articles,
			articleCategories,
		};
	}

	getDebugInfo(params: Params<Route<'getDebugInfo'>>, auth?: AuthContext): Response<Route<'getDebugInfo'>> {
		this.permissionService.canAccessAdmin(auth);

		return {
			nodeVersion: process.version,
			platform: process.platform,
			uptimeSeconds: Math.floor(process.uptime()),
			memoryUsageBytes: process.memoryUsage().rss,
			checkedAt: new Date().toISOString(),
		};
	}
}
