import {AdminArticleCategoryType, ArticleCategoryName, ArticleCategoryType, ArticleHeadingType, ArticleType} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Article} from '../entities/Article';
import {ArticleCategory} from '../entities/ArticleCategory';

type CategoryPathRow = {
	id: string;
	category_path: ArticleCategoryType[];
};

export type AdminArticleMetadata = Pick<Article, 'id' | 'version' | 'title' | 'url' | 'updatedAt'> & {
	category: Pick<Article['category'], 'id' | 'name'>;
	author: Pick<Article['author'], 'id' | 'username' | 'firstName' | 'lastName'>;
	categoryPath: ArticleCategoryType[];
};

export type AdminArticleDetail = AdminArticleMetadata & Pick<Article, 'content' | 'createdAt'>;

type AdminArticleCategoryEntity = {category: ArticleCategory; categoryPath: ArticleCategoryType[]};

export class ArticleRepository extends BaseRepository<Article> {
	private async getCategoryPaths(categoryName: ArticleCategoryName) {
		const rows = await this.execute<CategoryPathRow[]>(
			`with recursive categories as (
				select id, array[id] as category_ids,
					jsonb_build_array(jsonb_build_object('id', id, 'name', name)) as category_path
				from article_category
				where name = ? and parent_id is null
				union all
				select child.id, array_append(categories.category_ids, child.id),
					categories.category_path || jsonb_build_array(jsonb_build_object('id', child.id, 'name', child.name))
				from article_category as child
				join categories on child.parent_id = categories.id
				where child.id <> all (categories.category_ids)
			)
			select id, category_path from categories`,
			[categoryName],
		);

		return new Map(rows.map(row => [row.id, row.category_path]));
	}

	private async getPublicCategoryPaths() {
		const [supportCategoryPaths, newsCategoryPaths] = await Promise.all([
			this.getCategoryPaths(ArticleCategoryName.Support),
			this.getCategoryPaths(ArticleCategoryName.News),
		]);
		return new Map([...supportCategoryPaths, ...newsCategoryPaths]);
	}

	async getAdminCategories(): Promise<AdminArticleCategoryType[]> {
		const categoryPaths = await this.getPublicCategoryPaths();
		return [...categoryPaths.values()]
			.map(categoryPath => ({
				...categoryPath[categoryPath.length - 1],
				categoryPath,
				section: categoryPath[0].name as ArticleCategoryName,
			}))
			.sort((first, second) =>
				first.categoryPath
					.map(category => category.name)
					.join(' › ')
					.localeCompare(second.categoryPath.map(category => category.name).join(' › ')),
			);
	}

	async getAdminCategoryById(id: string): Promise<AdminArticleCategoryEntity> {
		const categoryPath = (await this.getPublicCategoryPaths()).get(id);
		if (!categoryPath) throw new Error('Article category must belong to Support or News.');

		const category = await this.getEntityManager().findOneOrFail(ArticleCategory, {id});
		return {category, categoryPath};
	}

	async getByUrl(url: string): Promise<ArticleType> {
		const categoryPaths = await this.getCategoryPaths(ArticleCategoryName.Support);
		const categoryIds = [...categoryPaths.keys()];
		const article = await this.findOneOrFail({url, category: {id: {$in: categoryIds}}}, {populate: ['category']});

		return {...article, categoryPath: categoryPaths.get(article.category.id) ?? []};
	}

	async getNewsByUrl(url: string): Promise<ArticleType> {
		const categoryPaths = await this.getCategoryPaths(ArticleCategoryName.News);
		const categoryIds = [...categoryPaths.keys()];
		const article = await this.findOneOrFail({url, category: {id: {$in: categoryIds}}}, {populate: ['category']});

		return {...article, categoryPath: categoryPaths.get(article.category.id) ?? []};
	}

	private async getArticleHeadings(
		categoryName: ArticleCategoryName,
		orderBy: {title: 'asc'} | {createdAt: 'desc'},
	): Promise<ArticleHeadingType[]> {
		const categoryPaths = await this.getCategoryPaths(categoryName);
		const categoryIds = [...categoryPaths.keys()];
		const articles = await this.find(
			{category: {id: {$in: categoryIds}}},
			{
				fields: ['id', 'title', 'url', 'createdAt', 'category.id', 'category.name'],
				orderBy,
				populate: ['category'],
			},
		);

		return articles.map(article => ({
			id: article.id,
			title: article.title,
			url: article.url,
			createdAt: article.createdAt,
			category: article.category,
			categoryPath: categoryPaths.get(article.category.id) ?? [],
		}));
	}

	getHeadings(): Promise<ArticleHeadingType[]> {
		return this.getArticleHeadings(ArticleCategoryName.Support, {title: 'asc'});
	}

	getNewsHeadings(): Promise<ArticleHeadingType[]> {
		return this.getArticleHeadings(ArticleCategoryName.News, {createdAt: 'desc'});
	}

	async getAdminArticles({limit, offset}: {limit: number; offset: number}): Promise<{items: AdminArticleMetadata[]; totalCount: number}> {
		const [supportCategoryPaths, newsCategoryPaths] = await Promise.all([
			this.getCategoryPaths(ArticleCategoryName.Support),
			this.getCategoryPaths(ArticleCategoryName.News),
		]);
		const categoryPaths = new Map([...supportCategoryPaths, ...newsCategoryPaths]);
		const categoryIds = [...categoryPaths.keys()];
		const where = {category: {id: {$in: categoryIds}}};

		const [articles, totalCount] = await Promise.all([
			this.find(where, {
				limit,
				offset,
				orderBy: {updatedAt: 'desc'},
				fields: [
					'id',
					'version',
					'title',
					'url',
					'createdAt',
					'updatedAt',
					'category.id',
					'category.name',
					'author.id',
					'author.username',
					'author.firstName',
					'author.lastName',
				],
				populate: ['category', 'author'],
			}),
			this.count(where),
		]);

		return {
			items: articles.map(article => ({...article, categoryPath: categoryPaths.get(article.category.id) ?? []})),
			totalCount,
		};
	}

	async getAdminArticleById(id: string): Promise<AdminArticleDetail> {
		const [supportCategoryPaths, newsCategoryPaths] = await Promise.all([
			this.getCategoryPaths(ArticleCategoryName.Support),
			this.getCategoryPaths(ArticleCategoryName.News),
		]);
		const categoryPaths = new Map([...supportCategoryPaths, ...newsCategoryPaths]);
		const categoryIds = [...categoryPaths.keys()];
		const article = await this.findOneOrFail(
			{id, category: {id: {$in: categoryIds}}},
			{
				fields: [
					'id',
					'version',
					'content',
					'title',
					'url',
					'createdAt',
					'updatedAt',
					'category.id',
					'category.name',
					'author.id',
					'author.username',
					'author.firstName',
					'author.lastName',
				],
				populate: ['category', 'author'],
			},
		);

		return Object.assign(article, {categoryPath: categoryPaths.get(article.category.id) ?? []});
	}

	async hasUrlInSection({url, articleId, section}: {url: string; articleId?: string; section: ArticleCategoryName}) {
		const categoryPaths = await this.getCategoryPaths(section);
		return Boolean(
			await this.findOne({
				url,
				...(articleId ? {id: {$ne: articleId}} : {}),
				category: {id: {$in: [...categoryPaths.keys()]}},
			}),
		);
	}
}
