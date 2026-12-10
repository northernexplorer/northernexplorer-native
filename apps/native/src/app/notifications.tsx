import {lazy} from 'react';
import {Layout} from '~/layout/Layout/Layout';

const Notifications = lazy(() => import('~/system/Notifications').then(module => ({default: module.Notifications})));

export default function NotificationsPage() {
	return <Layout Content={Notifications} title="Notifications" displayTitle />;
}
