import {createHash} from 'crypto';
import {SpacesManagementService} from '@northernexplorer/tools';
import {Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {wrap} from '@mikro-orm/core';
import {Repositories} from '../../core/repositories';
import {TokenService} from '../services/TokenService';
import {PermissionService} from '../services/PermisionService';
import {CaptchaService} from '../services/CaptchaService';
import {EmailSendService} from '../../system/services/EmailSendService';
import {getDomainConfig} from '../../config';
import {AuthContext} from '../../core/types';
import {BaseController} from '../../core/BaseController';
import {Subscription} from '../entities/Subscription';
import {User} from '../entities/User';
import {UserService} from '../entities/UserService';
import {Session} from '../entities/Session';
import {Avatar} from '../entities/Avatar';
import {PointOfInterestList} from '../../location/entities/PointOfInterestList';
import {Cart} from '../../store/entities/Cart';

type Route<M extends keyof ROUTES['user']['UserController']> = RouteDefinition<'user', 'UserController'>[M];

export class UserController extends BaseController {
	constructor(repos: Repositories) {
		super(repos);
	}

	private tokenService = new TokenService();
	private permissionService = new PermissionService();
	private emailSendService = new EmailSendService();
	private captchaService = new CaptchaService();
	private spacesManagementService = new SpacesManagementService({
		region: getDomainConfig().SPACES_REGION,
		defaultBucket: getDomainConfig().SPACES_BUCKET,
		spacesSecretKey: getDomainConfig().SPACES_SECRET_KEY,
		spacesAccessKey: getDomainConfig().SPACES_ACCESS_KEY,
	});

	async getCaptcha(): Promise<Response<Route<'getCaptcha'>>> {
		return Promise.resolve(this.captchaService.generateCaptcha());
	}

	async register(params: Params<Route<'register'>>): Promise<Response<Route<'register'>>> {
		if (params.website) throw new Error('Form submission failed. Please try again.');

		this.captchaService.verifyCaptcha(params.captchaId, params.captchaAnswer);

		const existingUserWithEmail = await this.repos.user.findByIdentifier(params.email.toLowerCase());
		if (existingUserWithEmail) throw new Error('This email address is already in use.');

		const existingUserWithUsername = await this.repos.user.findByIdentifier(params.username.toLowerCase());
		if (existingUserWithUsername) throw new Error('This username is already taken.');

		await this.repos.userService.passwordValidation({
			password: params.password,
			confirmPassword: params.confirmPassword,
		});
		const passwordHash = await this.repos.userService.hashPassword(params.password);

		const subscriptionLevel = await this.repos.subscriptionLevel.getByName('Core');

		const subscription = new Subscription({subscriptionLevel});
		this.persist(subscription);

		const user = new User({
			email: params.email.toLowerCase(),
			firstName: params.firstName,
			lastName: params.lastName,
			username: params.username.toLowerCase(),
			birthday: params.birthday,
			gender: params.gender,
			isActive: false,
			subscription,
		});

		this.persist(user);

		const cart = new Cart({user});
		this.persist(cart);

		const userService = new UserService({user, passwordHash, passwordCreatedAt: user.createdAt});
		this.persist(userService);

		const pointOfInterestList = new PointOfInterestList({name: 'Favorites', isDefault: true, user});
		this.persist(pointOfInterestList);

		await this.flush();

		const activationToken = this.tokenService.generateToken({userId: user.id, email: user.email.toLowerCase()}, 'account_activation');
		const activationUrl = `${getDomainConfig().WEB_URL}/user/activate?token=${activationToken}`;

		await this.emailSendService.send({
			to: user.email.toLowerCase(),
			subject: 'Northern Explorer: Welcome',
			html: `
            <h1>Welcome to Northern Explorer!</h1>
            <p>Please click the button below to activate your account and start exploring:</p>
            <a href="${activationUrl}" style="background: #0088cc; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Activate Account
            </a>
            <p>Or copy and paste this link into your browser:</p>
            <p>${activationUrl}</p>
            <p><em>This link will expire in 24 hours.</em></p>
          `,
		});

		return {success: true};
	}

	async login(params: Params<Route<'login'>>, auth?: AuthContext): Promise<Response<Route<'login'>>> {
		const user = await this.repos.user.findByIdentifier(params.login.identifier.toLowerCase());
		if (!user) throw new Error("We couldn't find an account matching that information.");
		if (!user.isActive) throw new Error("Your account isn't active yet. Please check your email for the activation link.");

		const userService = await this.repos.userService.getByUser(user);
		const isPasswordValid = await this.repos.userService.checkPassword(params.login.password, userService.passwordHash);
		if (!isPasswordValid) throw new Error('Incorrect password. Please try again or tap forgot password to reset it.');

		const accessToken = this.tokenService.generateAccessToken({
			userId: user.id,
			email: user.email.toLowerCase(),
		});

		const refreshToken = this.tokenService.generateRefreshToken({
			userId: user.id,
		});

		const refreshTokenHash = this.repos.session.hashToken(refreshToken);

		const {exp} = this.tokenService.verifyRefreshToken(refreshToken);

		const session = new Session({
			expiresAt: new Date(exp! * 1000),
			ipAddress: auth?.ipAddress || '',
			firstLoginAt: new Date(),
			lastLoginAt: new Date(),
			refreshTokenHash,
			user,
			clientName: params.device.clientName,
			osName: params.device.osName,
			platform: params.device.platform,
		});

		this.persist(session);
		await this.flush();

		return {
			userId: user.id,
			email: user.email.toLowerCase(),
			username: user.username.toLowerCase(),
			roles: user.roles,
			accessToken,
			refreshToken,
		};
	}

	async logout(params: Params<Route<'logout'>>): Promise<Response<Route<'logout'>>> {
		const refreshTokenHash = this.repos.session.hashToken(params.refreshToken);
		const session = await this.repos.session.getByRefreshHash(refreshTokenHash);
		if (session) {
			await this.repos.session.delete(session);
		}
		return {success: true};
	}

	async forgotPassword(params: Params<Route<'forgotPassword'>>): Promise<Response<Route<'forgotPassword'>>> {
		const user = await this.repos.user.findByIdentifier(params.email.toLowerCase());
		if (!user) throw new Error("We couldn't find an account matching that information.");
		if (!user.isActive) throw new Error("Your account isn't active yet. Please check your email for the activation link.");

		const resetPasswordToken = this.tokenService.generateToken({userId: user.id, email: user.email.toLowerCase()}, 'password_reset');
		const resetPasswordUrl = `${getDomainConfig().WEB_URL}/user/reset-password?token=${resetPasswordToken}`;

		await this.emailSendService.send({
			to: user.email.toLowerCase(),
			subject: 'Northern Explorer: Password Reset',
			html: `
               <h1>Reset your password</h1>
               <p>We received a request to reset your password. Click the button below to proceed:</p>
               <a href="${resetPasswordUrl}" style="background: #0088cc; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
                 Reset Password
               </a>
               <p>If you did not request this, please ignore this email.</p>
               <p><em>This link will expire in 24 hours.</em></p>
             `,
		});

		return {success: true};
	}

	async editProfile(params: Params<Route<'editProfile'>>, auth?: AuthContext): Promise<Response<Route<'editProfile'>>> {
		const {targetId} = this.permissionService.canAccessProfile({targetId: params.userId}, auth);
		const {firstName, lastName, username, email, birthday, gender, isActive, createdAt} = params;
		if (isActive !== undefined || createdAt !== undefined) this.permissionService.canAccessAdmin(auth);
		if (createdAt !== undefined && !Number.isFinite(new Date(createdAt).getTime())) {
			throw new Error('Invalid creation date.');
		}
		if (firstName.trim().length < 2) throw new Error('First name is too short.');
		if (lastName.trim().length < 2) throw new Error('Last name is too short.');
		if (username.trim().length < 6) throw new Error('Username must be at least 6 characters.');
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Invalid email address.');
		if (!Number.isFinite(new Date(birthday).getTime())) {
			throw new Error('Invalid birthday.');
		}
		const user = await this.repos.user.getById(targetId);

		await this.repos.user.update(user.id, {userId: targetId, firstName, lastName, username, email, birthday, gender});
		if (isActive !== undefined) user.isActive = isActive;
		if (createdAt !== undefined) user.createdAt = new Date(createdAt);
		await this.flush();
		return {success: true};
	}

	async setRoles(params: Params<Route<'setRoles'>>, auth?: AuthContext): Promise<Response<Route<'setRoles'>>> {
		this.permissionService.canAccessAdmin(auth);

		const user = await this.repos.user.getById(params.userId);
		user.roles = [...params.roles];
		await this.flush();
		return {success: true};
	}

	async changePassword(params: Params<Route<'changePassword'>>, auth?: AuthContext): Promise<Response<Route<'changePassword'>>> {
		const user = await this.repos.user.getByUsername(params.username.toLowerCase());
		this.permissionService.canAccessProfile({targetId: user.id}, auth);

		const userService = await this.repos.userService.getByUser(user);
		await this.repos.userService.passwordValidation({
			password: params.newPassword,
			confirmPassword: params.confirmPassword,
			oldPassword: params.currentPassword,
			currentHash: userService.passwordHash,
		});

		userService.passwordHash = await this.repos.userService.hashPassword(params.newPassword);
		userService.passwordCreatedAt = new Date();

		await this.flush();

		return {
			success: true,
		};
	}

	async getAvatarDetails(params: Params<Route<'getAvatarDetails'>>): Promise<Response<Route<'getAvatarDetails'>>> {
		const user = await this.repos.user.getByUsername(params.username.toLowerCase());

		const subscription = await this.repos.subscription.getById(user.subscription.id);
		const subscriptionLevel = await this.repos.subscriptionLevel.getById(subscription.subscriptionLevel.id);

		return {
			firstName: user.firstName,
			subscriptionLevelName: subscriptionLevel.name,
			username: user.username,
			avatar: user.avatar
				? {
						id: user.avatar.id,
						version: user.avatar.version,
						url: user.avatar.url,
						fileExtension: user.avatar.fileExtension,
						filename: user.avatar.filename,
						mimeType: user.avatar.mimeType,
						processed: user.avatar.processed,
					}
				: undefined,
		};
	}

	async uploadAvatar(params: Params<Route<'uploadAvatar'>>, auth?: AuthContext): Promise<Response<Route<'uploadAvatar'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);

		const maxImageSizeBytes = 10 * 1024 * 1024;
		if (params.file.size > maxImageSizeBytes) {
			throw new Error(`File "${params.file.filename}" exceeds the maximum individual limit of 10 MB.`);
		}

		const user = await this.repos.user.getById(userId);

		const fileBuffer = Buffer.from(params.file.base64, 'base64');
		const hash = createHash('sha256').update(fileBuffer).digest('hex');

		const url = this.repos.avatar.generateNewUrl({fileExtension: params.file.fileExtension});

		await this.spacesManagementService.upload({
			key: url,
			body: fileBuffer,
			contentType: params.file.mimeType,
		});

		const avatar = new Avatar({
			fileExtension: params.file.fileExtension,
			filename: params.file.filename,
			mimeType: params.file.mimeType,
			size: params.file.size,
			url,
			user,
			hash,
		});

		this.persist(avatar);
		user.avatar = avatar;

		await this.flush();

		return {
			success: true,
			avatar: {
				id: avatar.id,
				version: avatar.version,
				url: avatar.url,
				fileExtension: avatar.fileExtension,
				filename: avatar.filename,
				mimeType: avatar.mimeType,
				processed: avatar.processed,
			},
		};
	}

	async removeAvatar(params: Params<Route<'removeAvatar'>>, auth?: AuthContext): Promise<Response<Route<'removeAvatar'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const user = await this.repos.user.getById(userId);

		if (user.avatar) {
			const originalKey = user.avatar.url.replace(/^\/+/, '');
			const dotIndex = originalKey.lastIndexOf('.');
			const basePath = dotIndex !== -1 ? originalKey.substring(0, dotIndex) : originalKey;
			const largeKey = `${basePath}_large.jpg`;
			const thumbnailKey = `${basePath}_thumbnail.jpg`;

			await Promise.all([
				this.spacesManagementService.remove(originalKey).catch(() => null),
				user.avatar.processed ? this.spacesManagementService.remove(largeKey).catch(() => null) : Promise.resolve(),
				user.avatar.processed ? this.spacesManagementService.remove(thumbnailKey).catch(() => null) : Promise.resolve(),
			]);

			user.avatar = undefined;
			await this.flush();
		}

		return {
			success: true,
		};
	}

	async getByUsername(params: Params<Route<'getByUsername'>>, auth?: AuthContext): Promise<Response<Route<'getByUsername'>>> {
		const user = await this.repos.user.getByUsername(params.username.toLowerCase());
		this.permissionService.canAccessProfile({targetId: user.id}, auth);

		return wrap(user).toObject();
	}

	async refresh(params: Params<Route<'refresh'>>): Promise<Response<Route<'refresh'>>> {
		const payload = (() => {
			try {
				return this.tokenService.verifyRefreshToken(params.refreshToken);
			} catch {
				throw new Error('Unauthorized: Session Expired');
			}
		})();
		if (!payload.userId) throw new Error('Unauthorized: Session Expired');

		const refreshHash = this.repos.session.hashToken(params.refreshToken);
		const session = await this.repos.session.getByRefreshHash(refreshHash);
		if (!session) throw new Error('Unauthorized: Session Expired');

		const user = await this.repos.user.getById(payload.userId);

		const accessToken = this.tokenService.generateAccessToken({userId: user.id, email: user.email.toLowerCase()});
		const newRefreshToken = this.tokenService.generateRefreshToken({userId: user.id});
		const newRefreshHash = this.repos.session.hashToken(newRefreshToken);

		session.refreshTokenHash = newRefreshHash;
		session.lastLoginAt = new Date();

		await this.flush();

		return {
			userId: user.id,
			email: user.email.toLowerCase(),
			username: user.username.toLowerCase(),
			accessToken,
			refreshToken: newRefreshToken,
			roles: user.roles,
		};
	}

	async activate(params: Params<Route<'activate'>>, auth?: AuthContext): Promise<Response<Route<'activate'>>> {
		const {userId} = this.tokenService.verifyToken(params.activationToken);

		const user = await this.repos.user.getById(userId);
		if (user.isActive) throw new Error('This account is already active. Try logging in!');

		user.isActive = true;
		await this.flush();

		const accessToken = this.tokenService.generateAccessToken({
			userId: user.id,
			email: user.email.toLowerCase(),
		});

		const refreshToken = this.tokenService.generateRefreshToken({
			userId: user.id,
		});

		const refreshTokenHash = this.repos.session.hashToken(refreshToken);

		const {exp} = this.tokenService.verifyRefreshToken(refreshToken);

		const session = new Session({
			expiresAt: new Date(exp! * 1000),
			ipAddress: auth?.ipAddress || '',
			firstLoginAt: new Date(),
			lastLoginAt: new Date(),
			refreshTokenHash,
			user,
			clientName: params.device.clientName,
			osName: params.device.osName,
			platform: params.device.platform,
		});
		this.persist(session);
		await this.flush();

		return {
			userId: user.id,
			email: user.email.toLowerCase(),
			username: user.username.toLowerCase(),
			accessToken,
			refreshToken,
			roles: user.roles,
		};
	}

	async resetPassword(params: Params<Route<'resetPassword'>>): Promise<Response<Route<'resetPassword'>>> {
		const {userId} = this.tokenService.verifyToken(params.token);

		const user = await this.repos.user.getById(userId);
		if (!user.isActive) throw new Error("Your account isn't active yet. Please check your email for the activation link.");

		const userService = await this.repos.userService.getByUser(user);
		await this.repos.userService.passwordValidation({
			password: params.newPassword,
			confirmPassword: params.confirmPassword,
		});

		userService.passwordHash = await this.repos.userService.hashPassword(params.newPassword);
		userService.passwordCreatedAt = new Date();

		await this.flush();

		return {
			success: true,
		};
	}

	async deleteUser(params: Params<Route<'deleteUser'>>, auth?: AuthContext): Promise<Response<Route<'deleteUser'>>> {
		const user = await this.repos.user.getByUsername(params.username.toLowerCase());
		this.permissionService.canAccessProfile({targetId: user.id}, auth);

		const subscription = await this.repos.subscription.getById(user.subscription.id);
		const sessions = await this.repos.session.getByUser(user);

		if (sessions.length > 0) {
			await this.repos.session.nativeDelete({id: {$in: sessions.map(s => s.id)}});
		}
		await this.repos.user.nativeDelete({id: user.id});
		await this.repos.subscription.nativeDelete({id: subscription.id});

		await this.flush();

		return {
			success: true,
		};
	}

	getAll(params: Params<Route<'getAll'>>, auth?: AuthContext): Promise<Response<Route<'getAll'>>> {
		this.permissionService.canAccessAdmin(auth);
		return this.repos.user.getAll({limit: params.limit, offset: params.offset});
	}

	getTopExplorers(params: Params<Route<'getTopExplorers'>>, auth?: AuthContext): Promise<Response<Route<'getTopExplorers'>>> {
		this.permissionService.canAccessAdmin(auth);
		if (params.period !== 'allTime' && params.period !== 'last30Days' && params.period !== 'last90Days')
			throw new Error('Invalid top explorers report period.');
		return this.repos.user.getTopExplorers(params.period);
	}

	async getAllPaginated(params: Params<Route<'getAllPaginated'>>, auth?: AuthContext): Promise<Response<Route<'getAllPaginated'>>> {
		const items = await this.getAll(params, auth);
		const totalCount = await this.repos.user.count({});
		return {items, totalCount};
	}

	async getTimeline(params: Params<Route<'getTimeline'>>): Promise<Response<Route<'getTimeline'>>> {
		const user = await this.repos.user.getByUsername(params.username);
		return this.repos.user.getTimeline({
			user,
			limit: params.limit,
			offset: params.offset,
		});
	}
}
