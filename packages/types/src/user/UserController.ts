import {GenericResponseType} from '../GenericResponseType';
import {FileUpload, ImageType, PointOfInterestSummary} from '../location';

export enum RolesEnum {
	Admin = 'Admin',
	FeaturePreview = 'FeaturePreview',
}

export enum GenderEnum {
	MALE = 'Male',
	FEMALE = 'Female',
	OTHER = 'Other',
}

export type UserAuthenticationType = {
	userId: string;
	email: string;
	username: string;
	accessToken: string;
	refreshToken: string;
	roles?: RolesEnum[];
};
type RegisterParams = {
	firstName: string;
	lastName: string;
	username: string;
	email: string;
	password: string;
	confirmPassword: string;
	acceptTerms: boolean;
	acceptPrivacy: boolean;
	website?: string;
	birthday: Date;
	gender: GenderEnum;
	captchaId: string;
	captchaAnswer: string;
};

export type CaptchaResponseType = {
	captchaId: string;
	image: string;
	svg: string;
};

type ActivateParams = {
	activationToken: string;
	device: Device;
};
type LoginParams = {
	login: Login;
	device: Device;
};
type LogoutParams = {
	refreshToken: string;
};
type Login = {
	identifier: string;
	password: string;
};
type Device = {
	osName: string;
	clientName: string;
	platform: string;
};
type ForgotPasswordParams = {
	email: string;
};
export type EditProfileParams = {
	firstName: string;
	lastName: string;
	username: string;
	email: string;
	userId: string;
	birthday: Date;
	gender: GenderEnum;
	isActive?: boolean;
	createdAt?: Date | string;
};
type ChangePasswordParams = {
	username: string;
	currentPassword: string;
	newPassword: string;
	confirmPassword: string;
};
type ResetPasswordParams = {
	token: string;
	newPassword: string;
	confirmPassword: string;
};
type GetByUsernameParams = {
	username: string;
};
export type AvatarHeaderType = {
	id: string;
	version: number;
	url: string;
	fileExtension: string;
	filename: string;
	mimeType: string;
	processed: boolean;
};

export type UserType = {
	id: string;
	version: number;
	firstName: string;
	lastName: string;
	username: string;
	email: string;
	score: number;
	createdAt: Date;
	isActive: boolean;
	roles?: RolesEnum[];
	birthday: Date;
	gender: GenderEnum;
	lastActive?: Date | null;
	subscriptionStatus?: string;
	subscriptionTier?: string;
	avatar?: AvatarHeaderType;
	subscription?: {
		id: string;
		version?: number;
		startDate?: Date;
		renewalDate?: Date | null;
		subscriptionLevel?: {
			id: string;
			name: string;
			cost?: number;
			description?: string;
		};
	};
	// Note: We intentionally exclude passwordHash here for API security
};

export type AvatarDetails = {
	subscriptionLevelName: string;
	firstName: string;
	username: string;
	avatar?: AvatarHeaderType;
};

export type UserSummary = {
	id: string;
	username: string;
	firstName: string;
	lastName: string;
	score: number;
	avatar?: AvatarHeaderType;
};
type RefreshParams = {
	refreshToken: string;
};

type DeleteUserParams = {
	username: string;
};

export type UserEvents = {
	date: Date;
	image?: ImageType;
	pointOfInterest?: PointOfInterestSummary;
};

export type TopExplorerPeriod = 'allTime' | 'last30Days' | 'last90Days';

export type TopExplorerType = {
	id: string;
	username: string;
	firstName: string;
	lastName: string;
	score: number;
};

export const UserController = {
	getCaptcha: {
		params: {} as Record<string, never>,
		response: {} as CaptchaResponseType,
	},
	register: {
		params: {} as RegisterParams,
		response: {success: true} as GenericResponseType,
	},
	login: {
		params: {} as LoginParams,
		response: {} as UserAuthenticationType,
	},
	logout: {
		params: {} as LogoutParams,
		response: {} as GenericResponseType,
	},
	forgotPassword: {
		params: {} as ForgotPasswordParams,
		response: {success: true} as GenericResponseType,
	},
	editProfile: {
		params: {} as EditProfileParams,
		response: {success: true} as GenericResponseType,
	},
	changePassword: {
		params: {} as ChangePasswordParams,
		response: {success: true} as GenericResponseType,
	},
	getByUsername: {
		params: {} as GetByUsernameParams,
		response: {} as UserType,
	},
	refresh: {
		params: {} as RefreshParams,
		response: {} as UserAuthenticationType,
	},
	activate: {
		params: {} as ActivateParams,
		response: {} as UserAuthenticationType,
	},
	resetPassword: {
		params: {} as ResetPasswordParams,
		response: {} as GenericResponseType,
	},
	deleteUser: {
		params: {} as DeleteUserParams,
		response: {} as GenericResponseType,
	},
	setRoles: {
		params: {} as {userId: string; roles: RolesEnum[]},
		response: {} as GenericResponseType,
	},
	getAll: {
		params: {} as {limit?: number; offset?: number; role?: RolesEnum},
		response: {} as UserType[],
	},
	getAllPaginated: {
		params: {} as {limit?: number; offset?: number; role?: RolesEnum},
		response: {} as {items: UserType[]; totalCount: number},
	},
	getTopExplorers: {
		params: {} as {period: TopExplorerPeriod},
		response: {} as TopExplorerType[],
	},
	getAvatarDetails: {
		params: {} as {username: string},
		response: {} as AvatarDetails,
	},
	getTimeline: {
		params: {} as {username: string; limit?: number; offset?: number},
		response: {} as UserEvents[],
	},
	uploadAvatar: {
		params: {} as {
			file: FileUpload;
		},
		response: null as unknown as {
			success: boolean;
			avatar: AvatarHeaderType;
		},
	},
	removeAvatar: {
		params: {} as Record<string, never>,
		response: null as unknown as {
			success: boolean;
		},
	},
};
