import {PropsWithChildren, useCallback} from 'react';
import {AvatarDetails} from '@northernexplorer/types';
import {NotificationProvider} from '~/system/NotificationContext';
import {CartProvider} from '~/store/CartContext';
import {useApiFetchOnMount} from '~/core/useApiFetch';
import {store} from '~/core/store';
import {useAppDispatch} from '~/core/storeHooks';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {cacheAvatarDetails, normalizeUsername} from '~/user/state/avatar/avatarSlice';

export function LayoutProviders({children}: PropsWithChildren) {
	const authentication = useAuthentication();
	const dispatch = useAppDispatch();
	const username = authentication?.username ?? '';
	const cacheKey = normalizeUsername(username);
	const onRequestStart = useCallback(() => store.getState().avatar.byUsername[cacheKey]?.revision ?? 0, [cacheKey]);
	const onSuccess = useCallback(
		(details: AvatarDetails, expectedRevision: number) => dispatch(cacheAvatarDetails({username, details, expectedRevision})),
		[dispatch, username],
	);

	useApiFetchOnMount('user', 'UserController', 'getAvatarDetails', username ? {username} : null, {
		skip: !username,
		onRequestStart,
		onSuccess,
	});

	return (
		<CartProvider>
			<NotificationProvider>{children}</NotificationProvider>
		</CartProvider>
	);
}
