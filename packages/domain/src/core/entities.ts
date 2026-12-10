import {
	CityCache,
	Country,
	Image,
	ImageLike,
	Organization,
	PointOfInterest,
	PointOfInterestList,
	PointOfInterestListItem,
	PointOfInterestSuggestion,
	Region,
	Review,
	ReviewLike,
	ReviewReply,
} from '../location';
import {Article, ArticleCategory, Migration, Notification, Report} from '../system';
import {WeatherCache, WeatherWarningCache} from '../environment';
import {Avatar, Session, Subscription, SubscriptionLevel, User, UserService} from '../user';
import {Product} from '../store';

export const entities = [
	Avatar,
	ArticleCategory,
	CityCache,
	Country,
	Image,
	ImageLike,
	Migration,
	Notification,
	Organization,
	PointOfInterest,
	PointOfInterestListItem,
	PointOfInterestList,
	PointOfInterestSuggestion,
	Region,
	Report,
	Review,
	ReviewReply,
	ReviewLike,
	Session,
	Subscription,
	SubscriptionLevel,
	Article,
	User,
	UserService,
	Product,
	WeatherCache,
	WeatherWarningCache,
];
