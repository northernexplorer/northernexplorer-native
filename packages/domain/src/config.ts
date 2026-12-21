export interface DomainConfig {
	WEATHER_API_KEY: string | undefined;
	ACCESS_SECRET: string;
	REFRESH_SECRET: string;
	EMAIL_API_KEY: string | undefined;
	EMAIL_FROM: string;
	ACTIVATION_SECRET: string;
	WEB_URL: string;
	REVENUE_CAT_ACCESS_CODE: string;
	REQUIRED_ANDROID_VERSION: string;
	REQUIRED_IOS_VERSION: string;
	SPACES_DOCUMENT_ROOT: string;
	SPACES_REGION: string;
	SPACES_BUCKET: string;
	SPACES_ACCESS_KEY: string;
	SPACES_SECRET_KEY: string;
	SQUARE_ACCESS_TOKEN?: string;
	SQUARE_LOCATION_ID?: string;
	SQUARE_ENVIRONMENT?: string;
}

let domainConfig: DomainConfig | undefined;

const requiredDomainConfigFields: readonly (keyof DomainConfig)[] = [
	'ACCESS_SECRET',
	'REFRESH_SECRET',
	'EMAIL_FROM',
	'ACTIVATION_SECRET',
	'WEB_URL',
	'REVENUE_CAT_ACCESS_CODE',
	'REQUIRED_ANDROID_VERSION',
	'REQUIRED_IOS_VERSION',
	'SPACES_DOCUMENT_ROOT',
	'SPACES_REGION',
	'SPACES_BUCKET',
	'SPACES_ACCESS_KEY',
	'SPACES_SECRET_KEY',
];

const optionalDomainConfigFields: readonly (keyof DomainConfig)[] = [
	'WEATHER_API_KEY',
	'EMAIL_API_KEY',
	'SQUARE_ACCESS_TOKEN',
	'SQUARE_LOCATION_ID',
	'SQUARE_ENVIRONMENT',
];

export function configureDomainConfig(config?: DomainConfig): void {
	const candidate = config && typeof config === 'object' ? config : ({} as DomainConfig);
	const invalidFields: string[] = [];

	for (const field of requiredDomainConfigFields) {
		const value = candidate[field];
		if (typeof value !== 'string' || value.trim().length === 0) {
			invalidFields.push(field);
		}
	}

	for (const field of optionalDomainConfigFields) {
		const value = candidate[field];
		if (value !== undefined && typeof value !== 'string') {
			invalidFields.push(field);
		}
	}

	if (invalidFields.length > 0) {
		throw new Error(`Invalid domain configuration fields: ${invalidFields.join(', ')}`);
	}

	domainConfig = Object.freeze({...candidate});
}

export function getDomainConfig(): DomainConfig {
	if (!domainConfig) {
		throw new Error('Domain configuration has not been provided by the host application.');
	}

	return domainConfig;
}
