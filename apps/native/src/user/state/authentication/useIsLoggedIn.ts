import {useAuthentication} from './useAuthentication';

export function useIsLoggedIn() {
	const authentication = useAuthentication();
	return !!(authentication?.username && authentication.accessToken);
}
