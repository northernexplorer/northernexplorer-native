import React from 'react';
import {Platform} from 'react-native';
import {ArticleAdsResponse, useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {usePermissions} from '~/user/state/subscription/usePermissions';
import {ArticleAdsPlacement} from '~/system/ArticleAdsPlacement';

type Props = {
	categoryId: string;
	children: React.ReactNode;
};

export function ArticleAds({categoryId, children}: Props) {
	const authentication = useAuthentication();
	const permissions = usePermissions();
	const requestScope = JSON.stringify({
		userId: authentication?.userId ?? null,
		accessToken: authentication?.accessToken ?? null,
		permissions,
	});
	const {data, loading} = useApiFetch<ArticleAdsResponse>(
		'system',
		'ArticleAdsController',
		'getForCategory',
		{categoryId},
		{fresh: true, silent: true, requestScope},
	);

	if (loading || !data) return <>{children}</>;

	const topAdUnitId = Platform.OS === 'android' ? data.androidTopAdUnitId : Platform.OS === 'ios' ? data.iosTopAdUnitId : null;
	const bottomAdUnitId = Platform.OS === 'android' ? data.androidBottomAdUnitId : Platform.OS === 'ios' ? data.iosBottomAdUnitId : null;

	return (
		<>
			<ArticleAdsPlacement position="top" code={data.topCode} adUnitId={topAdUnitId} />
			{children}
			<ArticleAdsPlacement position="bottom" code={data.bottomCode} adUnitId={bottomAdUnitId} />
		</>
	);
}
