export const SUBSCRIPTION_TIER_COLORS: Record<string, string> = {
	Core: '#B45309', // Warm Metallic Bronze
	Pathfinder: '#64748B', // Steel Silver
	Trailblazer: '#e1b800', // Rich Gold
	Explorer: '#059669', // Vivid Emerald
	Pioneer: '#DC2626', // Deep Ruby Red
};

export const SUBSCRIPTION_BADGE_BG_COLORS: Record<string, string> = {
	Core: '#FEF3C7', // Light Warm Cream / Copper Tint
	Pathfinder: '#F1F5F9', // Bright Ice Silver White
	Trailblazer: '#FEF9C3', // Soft Champagne Gold Glow
	Explorer: '#D1FAE5', // Mint Ice
	Pioneer: '#FEE2E2', // Light Rose Pearl
};

export function getSubscriptionColors(subscriptionLevelName?: string) {
	return {
		backgroundColor: SUBSCRIPTION_BADGE_BG_COLORS[subscriptionLevelName ?? ''] ?? '#eef2f6',
		borderColor: SUBSCRIPTION_TIER_COLORS[subscriptionLevelName ?? ''] ?? '#495057',
	};
}
