export const StatusController = {
	getStatus: {
		params: {} as {tick: number; androidVersion: string; iosVersion: string},
		response: {} as {online: boolean; upgradeRequired: boolean},
	},
	getOverview: {
		params: {} as Record<string, never>,
		response: {} as {
			users: number;
			pointOfInterestsPublished: number;
			pointOfInterestsDraft: number;
			pointOfInterestsRejected?: number;
			pendingReviews: number;
			pendingImages: number;
			pendingReports: number;
			pendingSuggestions?: number;
			incompleteOrders: number;
			countries?: number;
			regions?: number;
			organizations?: number;
			articles: number;
			articleCategories: number;
		},
	},
	getDebugInfo: {
		params: {} as Record<string, never>,
		response: {} as {
			nodeVersion: string;
			platform: string;
			uptimeSeconds: number;
			memoryUsageBytes: number;
			checkedAt: string;
		},
	},
};
