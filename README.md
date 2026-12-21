# Northern Explorer
Northern Explorer is a data and mapping platform built for modern explorers. Combining real-time meteorological data with historical records, it helps you discover the history around you. From planning backcountry expeditions to verifying historical landmarks, Northern Explorer provides the tools to map the wild and uncover the stories hidden in the landscape.

## Technologies
- Backend: Node.js, Express, PostgreSQL
- ORM: MikroORM
- Frontend: React Native (Expo)
- Maps: MapLibre GL

## Setup
- Clone the repository and navigate into the folder.
- Run yarn install to install dependencies.
- Copy the `.env.default` to `.env` for each app. Fill with the correct info.

## Development
- Database: Run yarn start in the apps/migrate directory to apply schema updates using the internal migration service.
- Server: Start the backend with `yarn start.server`.
- Web: Start the web frontend with `yarn start.web` (port 7001).
- Android: Start the android native app with `yarn start.android` (port 7002).

## Testing
- Add unit tests beside the code they test in `packages/domain/src`, using the `*.test.mjs` filename pattern.
- Run domain unit tests with `yarn test.domain`. Tests run automatically for pull requests in the `Unit Tests` check.
- To require tests before merging, add the `Unit Tests` status check to the required checks in the repository's GitHub branch protection rule or ruleset.

## API CORS
The server allows `http://localhost:7001`, `https://northernexplorer.org`, and `https://www.northernexplorer.org` by default. Set the server's `CORS` environment variable to a comma-separated list to replace these defaults; only include trusted origins. If you configure `CORS` in production, include `https://www.northernexplorer.org` and redeploy or restart the API for the change to take effect.

## Square checkout
New store orders can be paid by credit or debit card through Square-hosted checkout. Set `SQUARE_ACCESS_TOKEN` and `SQUARE_LOCATION_ID` on the server to enable it. Set `SQUARE_ENVIRONMENT=sandbox` to use Square's sandbox; otherwise the production API is used. Without Square credentials, checkout fails before an order is committed or inventory is reduced. Square payments are verified server-side when order history or admin orders are loaded; browser redirects do not mark orders as paid, and pending orders retain their checkout link so the buyer can resume payment. Existing e-transfer orders remain visible in order history.

For more detailed documentation, check out the docs directory.