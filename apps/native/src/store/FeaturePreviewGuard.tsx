import {PropsWithChildren} from 'react';
import {Redirect} from 'expo-router';
import {RolesEnum} from '@northernexplorer/types';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function useFeaturePreview() {
	const authentication = useAuthentication();
	return authentication?.roles?.includes(RolesEnum.FeaturePreview) ?? false;
}

export function FeaturePreviewGuard({children}: PropsWithChildren) {
	const hasFeaturePreview = useFeaturePreview();
	if (!hasFeaturePreview) return <Redirect href="/404" />;
	return <>{children}</>;
}
