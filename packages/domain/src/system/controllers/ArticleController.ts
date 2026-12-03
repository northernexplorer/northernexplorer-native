import {AdminArticleType, ArticleCategoryName, Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {Repositories} from '../../core/repositories';
import {BaseController} from '../../core/BaseController';
import {EmailSendService} from '../services/EmailSendService';
import {CaptchaService} from '../../user/services/CaptchaService';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {AdminArticleDetail, AdminArticleMetadata} from '../repositories/ArticleRepository';
import {Article} from '../entities/Article';
import {ArticleCategory} from '../entities/ArticleCategory';

type Route<M extends keyof ROUTES['system']['ArticleController']> = RouteDefinition<'system', 'ArticleController'>[M];

export class ArticleController extends BaseController {
	private emailSendService = new EmailSendService();
	private captchaService = new CaptchaService();
	private permissionService = new PermissionService();

	constructor(repos: Repositories) {
		super(repos);
	}

	async getCaptcha(): Promise<Response<Route<'getCaptcha'>>> {
		return Promise.resolve(this.captchaService.generateCaptcha());
	}

	public async getByUrl(params: Params<Route<'getByUrl'>>): Promise<Response<Route<'getByUrl'>>> {
		const {url} = params;
		return this.repos.article.getByUrl(url);
	}

	public async getNewsByUrl(params: Params<Route<'getNewsByUrl'>>): Promise<Response<Route<'getNewsByUrl'>>> {
		const {url} = params;
		return this.repos.article.getNewsByUrl(url);
	}

	getHeadings(): Promise<Response<Route<'getHeadings'>>> {
		return this.repos.article.getHeadings();
	}

	getNewsHeadings(): Promise<Response<Route<'getNewsHeadings'>>> {
		return this.repos.article.getNewsHeadings();
	}

	private formatAdminArticleMetadata(article: AdminArticleMetadata): Omit<AdminArticleType, 'content' | 'createdAt'> {
		return {
			id: article.id,
			version: article.version,
			title: article.title,
			url: article.url,
			updatedAt: article.updatedAt,
			author: {
				id: article.author.id,
				username: article.author.username,
				firstName: article.author.firstName,
				lastName: article.author.lastName,
			},
			category: {id: article.category.id, name: article.category.name},
			categoryPath: article.categoryPath,
		};
	}

	private formatAdminArticle(article: AdminArticleDetail): AdminArticleType {
		return {
			...this.formatAdminArticleMetadata(article),
			content: article.content,
			createdAt: article.createdAt,
		};
	}

	async getAllAdminPaginated(params: Params<Route<'getAllAdminPaginated'>>, auth?: AuthContext): Promise<Response<Route<'getAllAdminPaginated'>>> {
		this.permissionService.canAccessAdmin(auth);
		const requestedLimit = Number.isFinite(params.limit) ? Math.floor(params.limit!) : 20;
		const requestedOffset = Number.isFinite(params.offset) ? Math.floor(params.offset!) : 0;
		const limit = Math.min(Math.max(requestedLimit, 1), 100);
		const offset = Math.max(requestedOffset, 0);
		const {items, totalCount} = await this.repos.article.getAdminArticles({limit, offset});

		return {
			items: items.map(article => this.formatAdminArticleMetadata(article)),
			totalCount,
		};
	}

	async getAdminById(params: Params<Route<'getAdminById'>>, auth?: AuthContext): Promise<Response<Route<'getAdminById'>>> {
		this.permissionService.canAccessAdmin(auth);
		const article = await this.repos.article.getAdminArticleById(params.id);
		return this.formatAdminArticle(article);
	}

	async getAdminCategories(_params: Params<Route<'getAdminCategories'>>, auth?: AuthContext): Promise<Response<Route<'getAdminCategories'>>> {
		this.permissionService.canAccessAdmin(auth);
		return this.repos.article.getAdminCategories();
	}

	async createAdminCategory(params: Params<Route<'createAdminCategory'>>, auth?: AuthContext): Promise<Response<Route<'createAdminCategory'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (typeof params.name !== 'string' || !params.name.trim()) throw new Error('Category name is required.');
		if (typeof params.parentId !== 'string' || !params.parentId.trim()) throw new Error('Parent category is required.');
		const {category: parent} = await this.repos.article.getAdminCategoryById(params.parentId.trim());
		const category = new ArticleCategory(params.name.trim(), parent);
		this.persist(category);
		await this.flush();
		return {success: true};
	}

	async editAdminCategory(params: Params<Route<'editAdminCategory'>>, auth?: AuthContext): Promise<Response<Route<'editAdminCategory'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (typeof params.id !== 'string' || !params.id.trim()) throw new Error('Category ID is required.');
		if (typeof params.name !== 'string' || !params.name.trim()) throw new Error('Category name is required.');
		if (typeof params.parentId !== 'string' || !params.parentId.trim()) throw new Error('Parent category is required.');
		const {category, categoryPath} = await this.repos.article.getAdminCategoryById(params.id.trim());
		if (categoryPath.length < 2) throw new Error('Public section roots cannot be edited.');
		const {category: parent, categoryPath: parentPath} = await this.repos.article.getAdminCategoryById(params.parentId.trim());
		if (parentPath.some(item => item.id === category.id)) throw new Error('A category cannot be its own parent or a descendant of itself.');
		if (categoryPath[0].id !== parentPath[0]?.id) throw new Error('A category cannot be moved to another public section.');
		category.name = params.name.trim();
		category.parent = parent;
		await this.flush();
		return {success: true};
	}

	async createAdmin(params: Params<Route<'createAdmin'>>, auth?: AuthContext): Promise<Response<Route<'createAdmin'>>> {
		const {userId} = this.permissionService.canAccessAdmin(auth);
		if (typeof params.title !== 'string' || !params.title.trim()) throw new Error('Article title is required.');
		if (typeof params.url !== 'string' || !params.url.trim()) throw new Error('Article URL is required.');
		if (typeof params.content !== 'string' || !params.content.trim()) throw new Error('Article content is required.');
		if (typeof params.categoryId !== 'string' || !params.categoryId.trim()) throw new Error('Article category is required.');

		const {category, categoryPath} = await this.repos.article.getAdminCategoryById(params.categoryId.trim());
		const section = categoryPath[0]?.name;
		if (section !== ArticleCategoryName.Support && section !== ArticleCategoryName.News) {
			throw new Error('Article category must belong to Support or News.');
		}

		const url = params.url.trim();
		if (await this.repos.article.hasUrlInSection({url, section})) {
			throw new Error('An article with this URL already exists in this section.');
		}

		const author = await this.repos.user.getById(userId);
		const article = new Article({content: params.content, title: params.title.trim(), url, author, category});
		this.persist(article);
		await this.flush();

		return {success: true};
	}

	async editAdmin(params: Params<Route<'editAdmin'>>, auth?: AuthContext): Promise<Response<Route<'editAdmin'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (!params.id) throw new Error('Article ID is required.');
		if (typeof params.title !== 'string' || !params.title.trim()) throw new Error('Article title is required.');
		if (typeof params.url !== 'string' || !params.url.trim()) throw new Error('Article URL is required.');
		if (typeof params.content !== 'string' || !params.content.trim()) throw new Error('Article content is required.');

		const article = await this.repos.article.getAdminArticleById(params.id);
		if (typeof params.categoryId !== 'string' || !params.categoryId.trim()) throw new Error('Article category is required.');
		const {category, categoryPath} = await this.repos.article.getAdminCategoryById(params.categoryId.trim());
		const section = categoryPath[0]?.name;
		if (section !== ArticleCategoryName.Support && section !== ArticleCategoryName.News) {
			throw new Error('Article category must belong to Support or News.');
		}

		const url = params.url.trim();
		if (await this.repos.article.hasUrlInSection({url, articleId: article.id, section})) {
			throw new Error('An article with this URL already exists in this section.');
		}

		article.title = params.title.trim();
		article.url = url;
		article.content = params.content;
		article.category = category;
		await this.flush();

		return {success: true};
	}

	async contact(params: Params<Route<'contact'>>): Promise<Response<Route<'contact'>>> {
		if (params.website) {
			throw new Error('Form submission failed. Please try again.');
		}

		if (!params.name || !params.name.trim()) {
			throw new Error('Please enter your name.');
		}

		if (!params.email || !params.email.trim() || !params.email.includes('@')) {
			throw new Error('Please enter a valid email address.');
		}

		if (!params.subject || !params.subject.trim()) {
			throw new Error('Please enter a subject.');
		}

		if (!params.message || !params.message.trim()) {
			throw new Error('Please enter a message.');
		}

		this.captchaService.verifyCaptcha(params.captchaId, params.captchaAnswer);

		await this.emailSendService.send({
			to: 'support@northernexplorer.org',
			replyTo: params.email.trim().toLowerCase(),
			subject: `Northern Explorer Contact: ${params.subject.trim()}`,
			html: `
				<h2>Northern Explorer Contact Message</h2>
				<p><strong>Name:</strong> ${params.name.trim()}</p>
				<p><strong>Email:</strong> ${params.email.trim().toLowerCase()}</p>
				<p><strong>Subject:</strong> ${params.subject.trim()}</p>
				<p><strong>Message:</strong></p>
				<p style="white-space: pre-wrap;">${params.message.trim()}</p>
			`,
		});

		return {success: true};
	}
}
