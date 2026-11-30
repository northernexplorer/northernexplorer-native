# Native

## Opening website links in the app

The native app claims only the email routes `/user/activate` and `/user/reset-password` on `northernexplorer.org`. Android uses a verified app link and iOS uses a universal link; token query parameters (for example, `/user/activate?token=…` and `/user/reset-password?token=…`) are preserved. Other website paths continue to open in the browser.

The website's association files are generated after the web export. Set these public release identifiers in the environment used for the export:

- `ANDROID_SHA256_CERT_FINGERPRINT`: the SHA-256 fingerprint of the Android **Play App Signing** certificate (not the upload certificate). Colons may be included.
- `IOS_APP_ID_PREFIX`: the 10-character App ID Prefix for the iOS app. The generated app ID combines this prefix with the bundle ID in `apps/native/app.json`.

Then run `yarn workspace northernexplorer-native build:web` and publish the export, including `dist/.well-known/assetlinks.json` and `dist/.well-known/apple-app-site-association`. If an identifier is not set, generation warns and skips only that platform's file; malformed identifiers fail the export instead of publishing an invalid association. Configure each value before exporting for that platform. The files are public and must contain the signing identities used by the app distributed to users.

The native app must also be rebuilt and released after changing `app.json`. Verify both files on the deployed production host: `https://northernexplorer.org/.well-known/assetlinks.json` and `https://northernexplorer.org/.well-known/apple-app-site-association` should return `200` with a JSON content type, without redirecting, and the Apple association should list only the two email paths. On Android, open both email routes with token query parameters (for example, use `adb shell am start -a android.intent.action.VIEW -d 'https://northernexplorer.org/user/activate?token=TEST'`) and confirm the installed app handles them; also confirm an unrelated website path opens in the browser. On iOS, tap an email link on a device with the rebuilt app installed and check that unrelated website links remain in Safari. Use real, unexpired tokens for end-to-end account activation or password reset.

## Article ads

Native article banners use `react-native-google-mobile-ads` and require platform AdMob **app IDs** in the build environment:

- `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`
- `EXPO_PUBLIC_ADMOB_IOS_APP_ID`

Leave either value unset until that platform has a real AdMob app ID. The SDK config plugin is omitted when both are unset, and a platform with no app ID or no category ad-unit ID stays disabled without loading or initializing the SDK. No test or placeholder ad IDs are bundled. Android and iOS category **ad-unit IDs** are separately returned by the server; they are not the app IDs above.

Set the app IDs in the environment used by Expo or EAS Build. Since these values change native manifest/plist configuration, rebuild the development or production app after setting or changing them; Expo Go cannot run the native ads module. Native ads gather Google UMP consent before initializing the SDK, and ads remain hidden when consent is unavailable or does not permit ad requests. Google’s consent-message setup must also be configured in AdMob before live ads are enabled.