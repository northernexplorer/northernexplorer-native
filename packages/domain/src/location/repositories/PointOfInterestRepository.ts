import {
	CountryType,
	EntranceCostEnum,
	ImageStatusEnum,
	OrganizationType,
	PointOfInterestType,
	PointOfInterestTypeEnum,
	PublishStatusEnum,
	RegionType,
	RejectionReasonEnum,
	ReviewStatusEnum,
	SiteConditionEnum,
	VisitedFilterEnum,
} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {PointOfInterest} from '../entities/PointOfInterest';
import {User} from '../../user';
import {Image} from '../entities/Image';
import {buildSiteDifficultyFilter} from '../lib/siteDifficultyFilter';
import {ImageRepository} from './ImageRepository';

interface PointOfInterestRawRow {
	id: string;
	name: string;
	description: string;
	image: PointOfInterestType['image'];
	lat: string | number;
	lon: string | number;
	establishedYear: string | number | null;
	country: CountryType;
	region: RegionType;
	distanceMeters: number;
	status: PublishStatusEnum;
	rejectionReason?: RejectionReasonEnum;
	type: PointOfInterestTypeEnum[];
	organization: OrganizationType;
	entranceCost?: EntranceCostEnum;
	difficulty?: string;
	rating?: number | string;
	reviews?: {id: string; rating: number}[];
}

const ORDERED_ENTRANCE_COSTS = [
	EntranceCostEnum.FREE,
	EntranceCostEnum.TIER_1_10,
	EntranceCostEnum.TIER_11_25,
	EntranceCostEnum.TIER_26_50,
	EntranceCostEnum.TIER_50_PLUS,
];

function buildListFilter(listIds: string[] | undefined, userId?: string) {
	const selectedListIds = [...new Set(listIds ?? [])];
	if (selectedListIds.length === 0) return {sql: '', params: [] as string[]};
	if (!userId) return {sql: '1=0', params: [] as string[]};

	const placeholders = selectedListIds.map(() => '?').join(', ');
	return {
		sql: `EXISTS (SELECT 1 FROM point_of_interest_list_item list_filter JOIN point_of_interest_list list_filter_list ON list_filter_list.id = list_filter.list_id WHERE list_filter.point_of_interest_id = h.id AND list_filter.list_id IN (${placeholders}) AND list_filter_list.user_id = ?)`,
		params: [...selectedListIds, userId],
	};
}

export interface GetClosestPoisOptions {
	lat: number;
	lon: number;
	limit: number;
	offset?: number;
	showDrafts?: boolean;
	userId?: string;
	selectedPoiTypes?: PointOfInterestTypeEnum[];
	visitedFilter?: VisitedFilterEnum;
	minRating?: number | null;
	minDifficultyIndex?: number | null;
	maxDifficultyIndex?: number | null;
	minCostIndex?: number | null;
	maxCostIndex?: number | null;
	listIds?: string[];
}

export interface SearchPoisOptions {
	query: string;
	limit: number;
	offset: number;
	userId?: string;
	selectedPoiTypes?: PointOfInterestTypeEnum[];
	visitedFilter?: VisitedFilterEnum;
	minRating?: number | null;
	minDifficultyIndex?: number | null;
	maxDifficultyIndex?: number | null;
	minCostIndex?: number | null;
	maxCostIndex?: number | null;
	listIds?: string[];
	showDrafts?: boolean;
}

export class PointOfInterestRepository extends BaseRepository<PointOfInterest> {
	async getByIdPopulated(id: string, currentUserId?: string): Promise<PointOfInterestType> {
		const site = await this.findOneOrFail(
			{id},
			{populate: ['country', 'region', 'reviews', 'reviews.user', 'organization', 'images', 'images.user', 'images.likes', 'image']},
		);
		return this.serializePointOfInterest(site, currentUserId);
	}

	private serializePointOfInterest(site: PointOfInterest, currentUserId?: string): PointOfInterestType {
		// Filter reviews: show published reviews OR reviews belonging to the current user
		const visibleReviews = site.reviews.filter(review => review.status === ReviewStatusEnum.Approved || review.user.id === currentUserId);
		// Filter images: show published images OR images belonging to the current user
		const visibleImages = site.images.filter(image => image.status === ImageStatusEnum.Approved || image.user.id === currentUserId);

		return {
			id: site.id,
			name: site.name,
			description: site.description,
			image: site.image,
			lat: site.lat,
			lon: site.lon,
			establishedYear: site.establishedYear,
			rating: site.rating,
			difficulty: site.difficulty,
			entranceCost: site.entranceCost,
			conditions: site.conditions,
			country: site.country,
			region: site.region,
			status: site.status,
			rejectionReason: site.rejectionReason,
			type: site.type,
			organization: {
				id: site.organization.id,
				name: site.organization.name,
			},
			reviews: visibleReviews.map(review => ({
				id: review.id,
				description: review.description,
				rating: review.rating,
				difficulty: review.difficulty,
				entranceCost: review.entranceCost,
				conditions: review.conditions,
				status: review.status,
				user: {
					id: review.user.id,
					username: review.user.username,
					score: review.user.score,
					firstName: review.user.firstName,
					lastName: review.user.lastName,
				},
			})),
			images: visibleImages.map(image => ({
				id: image.id,
				version: image.version,
				url: image.url,
				fileExtension: image.fileExtension,
				filename: image.filename,
				mimeType: image.mimeType,
				size: image.size,
				likes: image.likes.length,
				altText: image.altText,
				processed: image.processed,
				createdAt: image.createdAt,
				status: image.status,
				user: {
					id: image.user.id,
					username: image.user.username,
					score: image.user.score,
					firstName: image.user.firstName,
					lastName: image.user.lastName,
				},
			})),
		};
	}

	async getClosest({
		lat,
		lon,
		limit,
		offset,
		showDrafts = false,
		userId,
		selectedPoiTypes = [],
		visitedFilter = VisitedFilterEnum.All,
		minRating,
		minDifficultyIndex,
		maxDifficultyIndex,
		minCostIndex,
		maxCostIndex,
		listIds,
	}: GetClosestPoisOptions): Promise<PointOfInterestType[]> {
		const params: unknown[] = [];

		// 1. Haversine SELECT parameters
		params.push(lat, lon, lat);

		// 2. JOIN parameters
		const applyVisitedFilter = Boolean(userId) && visitedFilter !== VisitedFilterEnum.All;
		let userJoinSql = '';
		let visitedFilterSql = '';

		if (applyVisitedFilter) {
			userJoinSql = `
    LEFT JOIN review rev_filter 
       ON rev_filter.point_of_interest_id = h.id 
       AND rev_filter.user_id = ?
 `;
			params.push(userId);

			if (visitedFilter === VisitedFilterEnum.Visited) {
				visitedFilterSql = `AND rev_filter.id IS NOT NULL`;
			} else {
				visitedFilterSql = `AND rev_filter.id IS NULL`;
			}
		}

		// 3. WHERE clause parameters
		const isDraftsEnabled = showDrafts === true || (showDrafts as unknown) === 'true';

		const allowedStatuses = isDraftsEnabled ? ['Published', 'Draft'] : ['Published'];
		const statusPlaceholders = allowedStatuses.map(() => '?').join(', ');
		const statusFilterSql = `AND h.status IN (${statusPlaceholders})`;
		params.push(...allowedStatuses);

		const hasTypeFilter = selectedPoiTypes.length > 0;
		let typeFilterSql = '';
		if (hasTypeFilter) {
			const typePlaceholders = selectedPoiTypes.map(() => '?').join(', ');
			typeFilterSql = `AND h.type && ARRAY[${typePlaceholders}]::text[]`;
			params.push(...selectedPoiTypes);
		}
		const {sql: listFilterSql, params: listFilterParams} = buildListFilter(listIds, userId);
		if (listFilterSql) params.push(...listFilterParams);

		const {sql: difficultyFilterSql, params: difficultyParams} = buildSiteDifficultyFilter(maxDifficultyIndex, minDifficultyIndex);
		params.push(...difficultyParams);

		let costFilterSql = '';
		if (minCostIndex !== undefined || maxCostIndex !== undefined) {
			const min = minCostIndex !== undefined && minCostIndex !== null ? Math.max(0, minCostIndex) : 0;
			const max =
				maxCostIndex !== undefined && maxCostIndex !== null
					? Math.min(ORDERED_ENTRANCE_COSTS.length - 1, maxCostIndex)
					: ORDERED_ENTRANCE_COSTS.length - 1;

			if (min > max) {
				costFilterSql = 'AND 1=0';
			} else {
				const allowedCosts = ORDERED_ENTRANCE_COSTS.slice(min, max + 1);
				if (allowedCosts.length > 0) {
					const costPlaceholders = allowedCosts.map(() => '?').join(', ');
					costFilterSql = `AND (h.entrance_cost IN (${costPlaceholders}) OR h.entrance_cost IS NULL)`;
					params.push(...allowedCosts);
				}
			}
		}

		// 4. HAVING clause parameter
		let minRatingSql = '';
		if (minRating !== null && minRating !== undefined) {
			minRatingSql = `HAVING COALESCE(AVG(rev.rating), 0) >= ?`;
			params.push(minRating);
		}

		// 5. Outer LIMIT and OFFSET parameters
		params.push(limit);

		let offsetSql = '';
		if (offset !== undefined) {
			offsetSql = 'OFFSET ?';
			params.push(offset);
		}

		const query = `
			SELECT id, name, description, image, lat, lon, country, region, organization, status, rejection_reason as "rejectionReason", type,
				   difficulty, entrance_cost as "entranceCost", rating, reviews,
				   established_year as "establishedYear", distance_meters as distanceMeters
			FROM (
					 SELECT h.id, h.name, h.description, h.lat, h.lon, h.status, h.rejection_reason, h.type,
							h.difficulty, h.entrance_cost,
							CASE WHEN img.id IS NOT NULL THEN
									 json_build_object(
										 'id', img.id,
										 'version', img.version,
										 'url', img.url,
										 'fileExtension', img.file_extension,
										 'filename', img.filename,
										 'mimeType', img.mime_type,
										 'size', img.size,
										 'altText', img.alt_text,
										 'processed', img.processed,
										 'createdAt', img.created_at,
										 'status', img.status
									 )
								 ELSE NULL END AS image,
							COALESCE(AVG(rev.rating), 0) as rating,
							COALESCE(
								json_agg(
									json_build_object('id', rev.id, 'rating', rev.rating)
								) FILTER (WHERE rev.id IS NOT NULL),
								'[]'
							) as reviews,
							json_build_object(
								'id', c.id,
								'name', c.name
							) as country,
							json_build_object(
								'id', r.id,
								'name', r.name,
								'country', json_build_object(
									'id', c.id,
									'name', c.name
										   )
							) AS region,
							(SELECT json_build_object('id', org.id, 'name', org.name) FROM organization org WHERE org.id = h.organization_id) AS organization,
							h.established_year,
							(6371000 * acos(
								LEAST(1.0, GREATEST(-1.0,
													cos(radians(?)) * cos(radians(h.lat)) * cos(radians(h.lon) - radians(?)) +
													sin(radians(?)) * sin(radians(h.lat))
										   ))
									   )) AS distance_meters
					 FROM point_of_interest h
							  JOIN country c ON h.country_id = c.id
							  JOIN region r ON h.region_id = r.id
							  LEFT JOIN image img ON h.image_id = img.id
							  LEFT JOIN review rev ON rev.point_of_interest_id = h.id
						 ${userJoinSql}
					 WHERE 1=1
						 ${statusFilterSql}
						 ${typeFilterSql}
						 ${listFilterSql ? `AND ${listFilterSql}` : ''}
						 ${visitedFilterSql}
						 ${difficultyFilterSql}
						 ${costFilterSql}
					 GROUP BY h.id, h.status, h.rejection_reason, h.organization_id, c.id, r.id, img.id
						 ${minRatingSql}
				 ) AS spatial_search
			ORDER BY distanceMeters ASC
				LIMIT ?
				${offsetSql};
		`;

		const rawResults = (await this.execute(query, params)) as unknown as PointOfInterestRawRow[];

		return rawResults.map(site => ({
			id: site.id,
			name: site.name,
			description: site.description,
			image: site.image,
			country: site.country,
			region: site.region,
			rating: site.rating,
			difficulty: site.difficulty,
			entranceCost: site.entranceCost,
			reviews: site.reviews ?? [],
			lat: Number(site.lat),
			lon: Number(site.lon),
			establishedYear: site.establishedYear == null ? undefined : Number(site.establishedYear),
			status: site.status,
			rejectionReason: site.rejectionReason,
			type: site.type,
			organization: site.organization,
		})) as PointOfInterestType[];
	}

	async getById(id: string) {
		return this.findOneOrFail({id});
	}

	getDrafts({limit, offset}: {limit?: number; offset?: number}) {
		return this.find(
			{status: PublishStatusEnum.Draft},
			{
				limit,
				offset,
				orderBy: {createdAt: 'asc', name: 'asc'},
				populate: ['region', 'country', 'image'],
			},
		);
	}

	getRejected({limit, offset}: {limit?: number; offset?: number}) {
		return this.find(
			{status: PublishStatusEnum.Rejected},
			{
				limit,
				offset,
				orderBy: {updatedAt: 'desc', name: 'asc'},
				populate: ['region', 'country', 'image'],
			},
		);
	}

	getPublished({limit, offset}: {limit?: number; offset?: number}) {
		return this.find(
			{status: PublishStatusEnum.Published},
			{
				limit,
				offset,
				orderBy: {name: 'asc'},
				populate: ['region', 'country', 'image'],
			},
		);
	}

	async searchByName({
		query,
		limit,
		offset,
		userId,
		selectedPoiTypes = [],
		visitedFilter = VisitedFilterEnum.All,
		minRating,
		minDifficultyIndex,
		maxDifficultyIndex,
		minCostIndex,
		maxCostIndex,
		listIds,
		showDrafts = false,
	}: SearchPoisOptions): Promise<PointOfInterestType[]> {
		const normalizedQuery = query.trim();
		const escapedQuery = normalizedQuery.replace(/[\\%_]/g, '\\$&');
		const pattern = `%${escapedQuery}%`;
		const params: unknown[] = [];
		const allowedStatuses = showDrafts ? [PublishStatusEnum.Published, PublishStatusEnum.Draft] : [PublishStatusEnum.Published];
		const statusPlaceholders = allowedStatuses.map(() => '?').join(', ');
		params.push(...allowedStatuses, pattern, pattern);
		const filters = [`h.status IN (${statusPlaceholders})`, '(h.name ILIKE ? OR h.description ILIKE ?)'];

		if (selectedPoiTypes.length > 0) {
			const typePlaceholders = selectedPoiTypes.map(() => '?').join(', ');
			filters.push(`h.type && ARRAY[${typePlaceholders}]::text[]`);
			params.push(...selectedPoiTypes);
		}

		const listFilter = buildListFilter(listIds, userId);
		if (listFilter.sql) {
			filters.push(listFilter.sql);
			params.push(...listFilter.params);
		}

		if (userId && visitedFilter !== VisitedFilterEnum.All) {
			const visitedCondition = visitedFilter === VisitedFilterEnum.Visited ? 'EXISTS' : 'NOT EXISTS';
			filters.push(
				`${visitedCondition} (SELECT 1 FROM review visit_filter WHERE visit_filter.point_of_interest_id = h.id AND visit_filter.user_id = ?)`,
			);
			params.push(userId);
		}

		const {sql: difficultyFilterSql, params: difficultyParams} = buildSiteDifficultyFilter(maxDifficultyIndex, minDifficultyIndex);
		if (difficultyFilterSql) {
			filters.push(difficultyFilterSql.replace(/^AND /, ''));
			params.push(...difficultyParams);
		}

		if (minCostIndex !== undefined || maxCostIndex !== undefined) {
			const min = minCostIndex !== undefined && minCostIndex !== null ? Math.max(0, minCostIndex) : 0;
			const max =
				maxCostIndex !== undefined && maxCostIndex !== null
					? Math.min(ORDERED_ENTRANCE_COSTS.length - 1, maxCostIndex)
					: ORDERED_ENTRANCE_COSTS.length - 1;

			if (min > max) {
				filters.push('1=0');
			} else {
				const allowedCosts = ORDERED_ENTRANCE_COSTS.slice(min, max + 1);
				if (allowedCosts.length > 0) {
					const costPlaceholders = allowedCosts.map(() => '?').join(', ');
					filters.push(`(h.entrance_cost IN (${costPlaceholders}) OR h.entrance_cost IS NULL)`);
					params.push(...allowedCosts);
				}
			}
		}

		const minRatingSql = minRating === undefined || minRating === null ? '' : 'HAVING COALESCE(AVG(rev.rating), 0) >= ?';
		if (minRating !== undefined && minRating !== null) params.push(minRating);
		params.push(pattern, limit, offset);

		const querySql = `
			SELECT h.id
			FROM point_of_interest h
			LEFT JOIN review rev ON rev.point_of_interest_id = h.id
			WHERE ${filters.join('\n\t\t\t\tAND ')}
			GROUP BY h.id, h.name
			${minRatingSql}
			ORDER BY CASE WHEN h.name ILIKE ? THEN 0 ELSE 1 END, h.name ASC, h.id ASC
			LIMIT ? OFFSET ?
		`;
		const matchingRows = (await this.execute(querySql, params)) as {id: string}[];
		const ids = matchingRows.map(row => row.id);
		if (ids.length === 0) return [];

		const sites = await this.find(
			{id: {$in: ids}},
			{
				populate: ['country', 'region', 'reviews', 'reviews.user', 'organization', 'images', 'images.user', 'images.likes', 'image'],
			},
		);
		const sitesById = new Map(sites.map(site => [site.id, site]));

		return ids.flatMap(id => {
			const site = sitesById.get(id);
			return site ? [this.serializePointOfInterest(site, userId)] : [];
		});
	}

	async getNewest({limit = 5, offset = 0}: {limit?: number; offset?: number} = {}): Promise<PointOfInterestType[]> {
		const sites = await this.find(
			{status: PublishStatusEnum.Published},
			{
				limit,
				offset,
				orderBy: {createdAt: 'desc', name: 'asc'},
				populate: ['region', 'region.country', 'country', 'organization', 'image', 'reviews', 'reviews.user'],
			},
		);

		return sites.map(site => ({
			id: site.id,
			name: site.name,
			description: site.description,
			image: site.image,
			lat: site.lat,
			lon: site.lon,
			establishedYear: site.establishedYear,
			status: site.status,
			rejectionReason: site.rejectionReason,
			region: site.region,
			country: site.country,
			type: site.type,
			organization: {
				id: site.organization.id,
				name: site.organization.name,
			},
			rating: site.rating,
			difficulty: site.difficulty,
			entranceCost: site.entranceCost,
			conditions: site.conditions,
			reviews: site.reviews.getItems().map(r => ({
				id: r.id,
				rating: r.rating,
				description: r.description,
				difficulty: r.difficulty,
				entranceCost: r.entranceCost,
				conditions: r.conditions,
				status: r.status,
				user: {
					id: r.user.id,
					username: r.user.username,
					score: r.user.score,
					firstName: r.user.firstName,
					lastName: r.user.lastName,
				},
			})),
		})) as PointOfInterestType[];
	}

	getVisitedByUser(user: User) {
		return this.find({reviews: {user}}, {populate: ['reviews', 'region', 'country']});
	}

	async updateSystemGeneratedDetails(pointOfInterestRef: PointOfInterest | string): Promise<PointOfInterest> {
		// Fetch entity without pre-loading the entire reviews collection
		const pointOfInterest = typeof pointOfInterestRef === 'string' ? await this.findOneOrFail(pointOfInterestRef) : pointOfInterestRef;

		// Query only approved reviews directly from the database
		const approvedReviews = await pointOfInterest.reviews.matching({
			where: {status: ReviewStatusEnum.Approved},
		});

		// Handle zero-review reset edge case
		if (approvedReviews.length === 0) {
			pointOfInterest.rating = undefined;
			pointOfInterest.difficulty = undefined;
			pointOfInterest.entranceCost = undefined;
			pointOfInterest.conditions = undefined;
			pointOfInterest.updatedAt = new Date();
			return pointOfInterest;
		}

		// Calculate average rating
		const totalRating = approvedReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
		pointOfInterest.rating = Math.round((totalRating / approvedReviews.length) * 2) / 2;

		// Find mode for difficulty & entrance cost
		pointOfInterest.difficulty = this.getMode(approvedReviews.map(r => r.difficulty));

		pointOfInterest.entranceCost = this.getMode(approvedReviews.map(r => r.entranceCost));

		// Aggregate conditions while filtering out outliers
		const conditionCounts = new Map<SiteConditionEnum, number>();

		for (const review of approvedReviews) {
			for (const condition of new Set(review.conditions)) {
				conditionCounts.set(condition, (conditionCounts.get(condition) || 0) + 1);
			}
		}

		const minOccurrences = approvedReviews.length < 5 ? 1 : Math.ceil(approvedReviews.length * 0.2);

		const validConditions = Array.from(conditionCounts.entries())
			.filter(([, count]) => count >= minOccurrences)
			.map(([condition]) => condition);

		pointOfInterest.conditions = validConditions.length > 0 ? validConditions : undefined;
		pointOfInterest.updatedAt = new Date();

		return pointOfInterest;
	}

	async setCoverImage(image: Image) {
		if (!image.likes.isInitialized()) {
			await image.likes.init();
		}

		const pointOfInterest = await this.findOneOrFail(image.pointOfInterest.id, {populate: ['image', 'image.likes']});

		const currentLikesCount = pointOfInterest.image.likes.length;
		const candidateLikesCount = image.likes.length;

		if (pointOfInterest.image.url.toLowerCase().includes('default') || candidateLikesCount > currentLikesCount) {
			// @ts-expect-error errors due to a mikro-orm type definition
			pointOfInterest.image = image;
		}
	}

	async updateCoverImageOnDelete(image: Image) {
		const pointOfInterest = await this.findOneOrFail(image.pointOfInterest.id, {
			populate: ['image', 'images', 'images.likes', 'image.likes'],
		});

		if (pointOfInterest.image.id !== image.id) {
			return;
		}

		const remainingCandidates = pointOfInterest.images.getItems().filter(img => img.id !== image.id);

		if (remainingCandidates.length > 0) {
			remainingCandidates.sort((a, b) => {
				const aApproved = a.status === ImageStatusEnum.Approved ? 1 : 0;
				const bApproved = b.status === ImageStatusEnum.Approved ? 1 : 0;
				if (aApproved !== bApproved) {
					return bApproved - aApproved;
				}
				const aLikes = a.likes.length;
				const bLikes = b.likes.length;
				if (aLikes !== bLikes) {
					return bLikes - aLikes;
				}
				return b.createdAt.getTime() - a.createdAt.getTime();
			});

			// @ts-expect-error errors due to a mikro-orm type definition
			pointOfInterest.image = remainingCandidates[0];
		} else {
			const imageRepo = new ImageRepository(this.getEntityManager(), Image);
			const defaultImage = await imageRepo.getDefault(pointOfInterest.type.at(0) || PointOfInterestTypeEnum.HistoricSite);
			if (defaultImage) {
				// @ts-expect-error errors due to a mikro-orm type definition
				pointOfInterest.image = defaultImage;
			}
		}
	}

	private getMode<T>(arr: T[]): T | undefined {
		if (arr.length === 0) return undefined;
		const frequency: Record<string, number> = {};
		let maxFreq = 0;
		let mode: T = arr[0];

		for (const item of arr) {
			if (item === undefined || item === null) continue;
			const key = String(item);
			frequency[key] = (frequency[key] || 0) + 1;
			if (frequency[key] > maxFreq) {
				maxFreq = frequency[key];
				mode = item;
			}
		}
		return maxFreq > 0 ? mode : undefined;
	}
}
