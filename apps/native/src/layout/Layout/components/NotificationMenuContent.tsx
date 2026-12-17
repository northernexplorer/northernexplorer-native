import {Href, useRouter} from 'expo-router';
import {ScrollView, Text} from 'react-native';
import {NESpinner as Spinner} from '@northernexplorer/tools-web';
import {styles} from '~/layout/Layout/styles';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {NotificationList} from '~/system/components/NotificationList';
import {useNotificationStatus} from '~/system/NotificationContext';

export function NotificationMenuContent({onClose}: {onClose: () => void}) {
	const router = useRouter();
	const {data, loading, refetch} = useApiFetch('system', 'NotificationController', 'getAllPaginated', {limit: 5, offset: 0});
	const {mutate: markRead} = useApiMutation('system', 'NotificationController', 'markRead');
	const {refreshUnreadStatus} = useNotificationStatus();

	const handleMarkRead = async (id: string) => {
		const result = await markRead({id});
		if (result?.success) {
			await refetch();
			await refreshUnreadStatus();
		}
	};

	const handleOpenNotification = async (notification: {id: string; readAt: string | Date | null}, link: string) => {
		if (!notification.readAt) {
			const result = await markRead({id: notification.id});
			if (result?.success) {
				await refetch();
				await refreshUnreadStatus();
			}
		}
		onClose();
		router.push(link as Href);
	};

	if (loading || !data) return <Spinner />;

	return data.items.length > 0 ? (
		<ScrollView style={{maxHeight: 280}}>
			<NotificationList variant="dark" notifications={data.items} onOpen={handleOpenNotification} onMarkRead={handleMarkRead} />
		</ScrollView>
	) : (
		<Text style={styles.notificationMessage}>No notifications yet.</Text>
	);
}
