import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const ResetPasswordComplete = lazy(() => import('~/user/ResetPasswordComplete').then(module => ({default: module.ResetPasswordComplete})));

export default function () {
	return <Layout Content={ResetPasswordComplete} title="Paswword has been succesefully changed!" displayTitle />;
}
