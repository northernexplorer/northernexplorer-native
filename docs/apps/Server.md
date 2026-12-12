# Server

## Rate-limit false positives

`apps/server/src/index.ts` applies the global limiter to every `/api/` request. In `apps/server/src/core/rateLimiters.ts`, its budget is 150 requests per two minutes per IP address, not per user. Users behind the same NAT, VPN, or proxy therefore share a budget. Each running native app polls `StatusController/getStatus` every ten seconds (`apps/native/src/core/ConnectivityProvider.tsx`): 13 clients behind one IP can generate approximately 156 polls in two minutes, before any other API traffic. Startup and reconnect checks add more requests. Token refresh and retries can also increase request counts.

The same strict limiter instance is applied to login, registration, password recovery, and contact requests. Its ten requests per five minutes per IP are shared across those endpoints and users behind the same IP, so traffic to one endpoint can block another.

The limiter uses Express's client IP with `trust proxy` set to one hop. Other server code uses `getClientIp`, which prefers `do-connecting-ip` and then the first `x-forwarded-for` address. If the deployed proxy chain does not match the Express configuration, the limiter may see a shared proxy IP. Confirm the trusted proxy topology and compare limiter IPs with actual client IPs before changing proxy settings; forwarded headers must not be trusted from arbitrary clients.

To reduce false positives, consider a separately bounded status-check limit and separate budgets for sensitive endpoints, while retaining abuse protection. Validate any new thresholds against production traffic and shared-IP usage.

## Other
Errors thrown by the server are returned to the web/native and displayed in the UI. Thrown errors should always be user friendly, and not contain any sensitive information.