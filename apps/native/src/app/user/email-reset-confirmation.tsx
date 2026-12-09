import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const EmailResetConfirmation = lazy(() => import('~/user/EmailResetConfirmation').then(module => ({default: module.EmailResetConfirmation})));

export default function () {
	return <Layout Content={EmailResetConfirmation} title="You have been sent an email." displayTitle />;
}
