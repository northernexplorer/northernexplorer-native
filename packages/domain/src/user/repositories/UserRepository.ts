import {
	EditProfileParams,
	ImageType,
	PointOfInterestSummary,
	RolesEnum,
	TopExplorerPeriod,
	TopExplorerType,
	UserEvents,
	UserType,
} from '@northernexplorer/types';
import {wrap} from '@mikro-orm/core';
import {BaseRepository} from '../../core/BaseRepository';
import {User} from '../entities/User';
import {Image, Review} from '../../location';
import {Session} from '../entities/Session';

export class UserRepository extends BaseRepository<User> {
	async findByIdentifier(identifier: string): Promise<User | null> {
		return this.findOne({$or: [{email: identifier}, {username: identifier}]});
	}

	async update(id: string, data: EditProfileParams): Promise<void> {
		const user = await this.findOneOrFail({id});
		this.assign(user, {
			firstName: data.firstName,
			lastName: data.lastName,
			username: data.username,
			email: data.email,
			birthday: data.birthday,
			gender: data.gender,
		});
	}

	async getById(id: string) {
		return this.findOneOrFail({id}, {populate: ['avatar', 'subscription', 'subscription.subscriptionLevel']});
	}
	async getByUsername(username: string) {
		return this.findOneOrFail({username}, {populate: ['avatar', 'subscription', 'subscription.subscriptionLevel']});
	}

	async getAll({limit, offset, role}: {limit?: number; offset?: number; role?: RolesEnum}): Promise<UserType[]> {
		const users = await this.findAll({
			where: this.getRoleFilter(role),
			populate: ['avatar', 'subscription', 'subscription.subscriptionLevel'],
			orderBy: {firstName: 'asc'},
			limit,
			offset,
		});

		const userIds = users.map(user => user.id);
		const sessions =
			userIds.length > 0
				? await this.getEntityManager().find(Session, {
						user: {$in: userIds},
					})
				: [];

		const lastActiveMap = new Map<string, Date>();
		for (const session of sessions) {
			const current = lastActiveMap.get(session.user.id);
			if (!current || session.lastLoginAt > current) {
				lastActiveMap.set(session.user.id, session.lastLoginAt);
			}
		}

		return users.map(user => {
			const plain = wrap(user).toObject();
			const lastActive = lastActiveMap.get(user.id) || null;
			const subscriptionStatus = user.subscription.subscriptionLevel.name || 'Core';

			return {
				...plain,
				lastActive,
				subscriptionStatus,
				subscriptionTier: subscriptionStatus,
			} as unknown as UserType;
		});
	}

	async countByRole(role?: RolesEnum): Promise<number> {
		return this.count(this.getRoleFilter(role));
	}

	private getRoleFilter(role?: RolesEnum) {
		return role ? {roles: {$contains: [role]}} : {};
	}

	isPostApproved(user: User) {
		return user.score >= 500;
	}

	async getTopExplorers(period: TopExplorerPeriod): Promise<TopExplorerType[]> {
		const days = period === 'last30Days' ? 30 : 90;
		const query =
			period === 'allTime'
				? `
					SELECT id, username, first_name AS "firstName", last_name AS "lastName", score
					FROM "user"
					ORDER BY score DESC, username ASC, id ASC
					LIMIT 100
				`
				: `
					SELECT u.id, u.username, u.first_name AS "firstName", u.last_name AS "lastName", SUM(c.score_delta)::integer AS score
					FROM "user_score_change" c
					JOIN "user" u ON u.id = c.user_id
					WHERE c.changed_at >= CURRENT_TIMESTAMP - INTERVAL '${days} days'
					GROUP BY u.id, u.username, u.first_name, u.last_name
					HAVING SUM(c.score_delta) <> 0
					ORDER BY score DESC, u.username ASC, u.id ASC
					LIMIT 100
				`;

		return this.execute<TopExplorerType[]>(query);
	}

	async getTimeline({user, limit, offset}: {user: User; limit?: number; offset?: number}): Promise<UserEvents[]> {
		const params: (string | number)[] = [user.id, user.id];
		let paginationSql = '';

		if (limit !== undefined) {
			paginationSql = ` LIMIT ? OFFSET ?`;
			params.push(Number(limit), offset !== undefined ? Number(offset) : 0);
		}

		const query = `
			SELECT 'image' AS "type", id, created_at AS "date"
			FROM image
			WHERE user_id = ?
			UNION ALL
			SELECT 'poi' AS "type", id, created_at AS "date"
			FROM review
			WHERE user_id = ?
			ORDER BY "date" DESC
			${paginationSql}
		`;

		const rows = await this.execute<{type: 'image' | 'poi'; id: string; date: string | Date}[]>(query, params);

		if (rows.length === 0) {
			return [];
		}

		const imageIds = rows.filter(r => r.type === 'image').map(r => r.id);
		const reviewIds = rows.filter(r => r.type === 'poi').map(r => r.id);

		const [images, reviews] = await Promise.all([
			imageIds.length > 0
				? this.getEntityManager().find(
						Image,
						{id: {$in: imageIds}},
						{
							populate: ['likes', 'pointOfInterest', 'pointOfInterest.region', 'pointOfInterest.country', 'pointOfInterest.image'],
						},
					)
				: [],
			reviewIds.length > 0
				? this.getEntityManager().find(
						Review,
						{id: {$in: reviewIds}},
						{
							populate: ['pointOfInterest', 'pointOfInterest.region', 'pointOfInterest.country', 'pointOfInterest.image'],
						},
					)
				: [],
		]);

		const imageMap = new Map(images.map(img => [img.id, img]));
		const reviewMap = new Map(reviews.map(rev => [rev.id, rev]));

		const events: UserEvents[] = [];

		for (const row of rows) {
			if (row.type === 'image') {
				const image = imageMap.get(row.id);
				if (image) {
					const {likes, ...imageWithoutLikes} = image;
					events.push({
						date: new Date(image.createdAt),
						image: {
							...imageWithoutLikes,
							likes: likes.length,
						} as unknown as ImageType,
					});
				}
			} else {
				const review = reviewMap.get(row.id);
				if (review) {
					events.push({
						date: new Date(review.createdAt),
						pointOfInterest: review.pointOfInterest as unknown as PointOfInterestSummary,
					});
				}
			}
		}

		return events;
	}
}
