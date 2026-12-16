import {PropsWithChildren} from 'react';
import {NotificationStatusProvider} from './NotificationStatusProvider';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function NotificationProvider({children}: PropsWithChildren) {
	const authentication = useAuthentication();
	return <NotificationStatusProvider userId={authentication?.userId}>{children}</NotificationStatusProvider>;
}
