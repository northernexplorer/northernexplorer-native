import {CaptchaResponseType, UserType} from '../user';

export enum ArticleCategoryName {
	Support = 'Support',
	News = 'News',
}

export type ArticleType = {
	id: string;
	version: number;
	content: string;
	title: string;
	url: string;
	createdAt: Date;
	updatedAt: Date;
	author: UserType;
	category: ArticleCategoryType;
	categoryPath: ArticleCategoryType[];
};

export type ArticleCategoryType = {
	id: string;
	name: string;
};

export type AdminArticleCategoryType = ArticleCategoryType & {
	categoryPath: ArticleCategoryType[];
	section: ArticleCategoryName;
};

export type ArticleHeadingType = {
	id: string;
	title: string;
	url: string;
	createdAt: Date;
	category: ArticleCategoryType;
	categoryPath: ArticleCategoryType[];
};

export type AdminArticleAuthorType = Pick<UserType, 'id' | 'username' | 'firstName' | 'lastName'>;

export type AdminArticleType = {
	id: string;
	version: number;
	content: string;
	title: string;
	url: string;
	createdAt: Date;
	updatedAt: Date;
	author: AdminArticleAuthorType;
	category: ArticleCategoryType;
	categoryPath: ArticleCategoryType[];
};

export type AdminArticleListItemType = Pick<
	AdminArticleType,
	'id' | 'version' | 'title' | 'url' | 'updatedAt' | 'author' | 'category' | 'categoryPath'
>;

export type ContactParams = {
	name: string;
	email: string;
	subject: string;
	message: string;
	captchaId: string;
	captchaAnswer: string;
	website?: string;
};

export const ArticleController = {
	getByUrl: {
		params: {} as {url: string},
		response: null as unknown as ArticleType,
	},
	getHeadings: {
		params: {} as Record<string, never>,
		response: null as unknown as ArticleHeadingType[],
	},
	getNewsByUrl: {
		params: {} as {url: string},
		response: null as unknown as ArticleType,
	},
	getNewsHeadings: {
		params: {} as Record<string, never>,
		response: null as unknown as ArticleHeadingType[],
	},
	getAllAdminPaginated: {
		params: {} as {limit?: number; offset?: number},
		response: null as unknown as {items: AdminArticleListItemType[]; totalCount: number},
	},
	getAdminById: {
		params: {} as {id: string},
		response: null as unknown as AdminArticleType,
	},
	getAdminCategories: {
		params: {} as Record<string, never>,
		response: null as unknown as AdminArticleCategoryType[],
	},
	createAdminCategory: {
		params: {} as {name: string; parentId: string},
		response: null as unknown as {success: boolean},
	},
	editAdminCategory: {
		params: {} as {id: string; name: string; parentId: string},
		response: null as unknown as {success: boolean},
	},
	createAdmin: {
		params: {} as {title: string; url: string; content: string; categoryId: string},
		response: null as unknown as {success: boolean},
	},
	editAdmin: {
		params: {} as {id: string; title: string; url: string; content: string; categoryId: string},
		response: null as unknown as {success: boolean},
	},
	getCaptcha: {
		params: {} as Record<string, never>,
		response: null as unknown as CaptchaResponseType,
	},
	contact: {
		params: {} as ContactParams,
		response: null as unknown as {success: boolean},
	},
};
