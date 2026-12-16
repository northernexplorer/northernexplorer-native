import {LunarController, WeatherController} from '../environment';
import {
	CityController,
	CountryController,
	ImageController,
	OrganizationController,
	PointOfInterestController,
	PointOfInterestSuggestionController,
	RegionController,
	ReviewController,
} from '../location';
import {ArticleController, NotificationController, RateController, ReportController, StatusController} from '../system';
import {SessionController, SubscriptionController, SubscriptionLevelController, UserController} from '../user';
import {CartController, DiscountCodeController, OrderController, ProductController} from '../store';
import {Repositories} from './repositories';
import {BaseController} from './BaseController';

export type ControllerConstructor = new (repos: Repositories) => BaseController;

export const controllers: ControllerConstructor[] = [
	LunarController,
	ImageController,
	CityController,
	PointOfInterestController,
	PointOfInterestSuggestionController,
	OrganizationController,
	CountryController,
	UserController,
	RegionController,
	ReviewController,
	ReportController,
	RateController,
	NotificationController,
	StatusController,
	SubscriptionController,
	SessionController,
	SubscriptionLevelController,
	ArticleController,
	WeatherController,
	ProductController,
	DiscountCodeController,
	CartController,
	OrderController,
];
