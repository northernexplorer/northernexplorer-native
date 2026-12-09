import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const EmailConfirmation = lazy(() => import('~/user/EmailConfirmation').then(module => ({default: module.EmailConfirmation})));

export default function () {
	return <Layout Content={EmailConfirmation} title="You have been sent an email." displayTitle />;
}
