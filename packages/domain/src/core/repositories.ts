import {EntityManager} from '@mikro-orm/postgresql';
import {WeatherCache, WeatherRepository} from '../environment';
import {
	CityCache,
	CityRepository,
	Country,
	CountryRepository,
	Image,
	ImageLike,
	ImageLikeRepository,
	ImageRepository,
	Organization,
	OrganizationRepository,
	PointOfInterest,
	PointOfInterestList,
	PointOfInterestListItem,
	PointOfInterestListItemRepository,
	PointOfInterestListRepository,
	PointOfInterestRepository,
	PointOfInterestSuggestion,
	PointOfInterestSuggestionRepository,
	Region,
	RegionRepository,
	Review,
	ReviewLike,
	ReviewLikeRepository,
	ReviewReply,
	ReviewReplyRepository,
	ReviewRepository,
} from '../location';
import {
	Avatar,
	AvatarRepository,
	Session,
	SessionRepository,
	Subscription,
	SubscriptionFeatureRepository,
	SubscriptionLevel,
	SubscriptionLevelRepository,
	SubscriptionRepository,
	User,
	UserRepository,
	UserService,
	UserServiceRepository,
} from '../user';
import {Article, ArticleRepository, Notification, NotificationRepository, Report, ReportRepository} from '../system';
import {SubscriptionFeature} from '../user/entities/SubscriptionFeature';
import {Product, ProductRepository} from '../store';

export type Repositories = ReturnType<typeof repositories>;

export function repositories(em: EntityManager) {
	return {
		avatar: new AvatarRepository(em, Avatar),
		city: new CityRepository(em, CityCache),
		country: new CountryRepository(em, Country),
		image: new ImageRepository(em, Image),
		imageLike: new ImageLikeRepository(em, ImageLike),
		organization: new OrganizationRepository(em, Organization),
		pointOfInterest: new PointOfInterestRepository(em, PointOfInterest),
		pointOfInterestSuggestion: new PointOfInterestSuggestionRepository(em, PointOfInterestSuggestion),
		pointOfInterestListItem: new PointOfInterestListItemRepository(em, PointOfInterestListItem),
		pointOfInterestList: new PointOfInterestListRepository(em, PointOfInterestList),
		region: new RegionRepository(em, Region),
		report: new ReportRepository(em, Report),
		notification: new NotificationRepository(em, Notification),
		review: new ReviewRepository(em, Review),
		reviewReply: new ReviewReplyRepository(em, ReviewReply),
		reviewLike: new ReviewLikeRepository(em, ReviewLike),
		session: new SessionRepository(em, Session),
		subscription: new SubscriptionRepository(em, Subscription),
		subscriptionFeature: new SubscriptionFeatureRepository(em, SubscriptionFeature),
		subscriptionLevel: new SubscriptionLevelRepository(em, SubscriptionLevel),
		article: new ArticleRepository(em, Article),
		user: new UserRepository(em, User),
		userService: new UserServiceRepository(em, UserService),
		weather: new WeatherRepository(em, WeatherCache),
		product: new ProductRepository(em, Product),
	};
}
