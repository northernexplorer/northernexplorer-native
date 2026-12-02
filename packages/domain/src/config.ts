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
}

let domainConfig: DomainConfig | undefined;

export function configureDomainConfig(config: DomainConfig): void {
	domainConfig = config;
}

export function getDomainConfig(): DomainConfig {
	if (!domainConfig) {
		throw new Error('Domain configuration has not been provided by the host application.');
	}

	return domainConfig;
}
