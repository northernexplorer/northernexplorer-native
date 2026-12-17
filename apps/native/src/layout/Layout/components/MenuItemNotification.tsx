import {NEButton} from '@northernexplorer/ui';
import {useState} from 'react';
import {Ionicons} from '@expo/vector-icons';
import {useRouter} from 'expo-router';
import {Modal, Pressable, Text, View} from 'react-native';
import {NotificationMenuContent} from './NotificationMenuContent';
import {styles} from '~/layout/Layout/styles';
import {useNotificationStatus} from '~/system/NotificationContext';

export function MenuItemNotification() {
	const [isOpen, setIsOpen] = useState(false);
	const router = useRouter();
	const {hasUnread} = useNotificationStatus();

	const handleViewAll = () => {
		setIsOpen(false);
		router.push('/notifications');
	};

	return (
		<>
			<NEButton
				unstyled
				primitive="pressable"
				accessibilityLabel={hasUnread ? 'Notifications, unread' : 'Notifications'}
				accessibilityRole="button"
				accessibilityState={{expanded: isOpen}}
				onPress={() => setIsOpen(true)}
				style={styles.menuItem}
			>
				<View style={styles.notificationIconContainer}>
					<Ionicons name="notifications-outline" size={18} color="#d9d9d9" />
					{hasUnread && <View style={styles.notificationBadge} />}
				</View>
			</NEButton>

			<Modal visible={isOpen} transparent={true} animationType="fade" onRequestClose={() => setIsOpen(false)}>
				<Pressable style={styles.notificationBackdrop} onPress={() => setIsOpen(false)}>
					<Pressable style={styles.notificationPanel} onPress={event => event.stopPropagation()}>
						<View style={styles.notificationHeader}>
							<Text style={styles.notificationTitle}>Notifications</Text>
							<NEButton
								unstyled
								primitive="pressable"
								accessibilityLabel="Close notifications"
								accessibilityRole="button"
								onPress={() => setIsOpen(false)}
							>
								<Ionicons name="close-outline" size={24} color="white" />
							</NEButton>
						</View>
						{isOpen && <NotificationMenuContent onClose={() => setIsOpen(false)} />}
						<NEButton
							unstyled
							primitive="pressable"
							accessibilityLabel="View all notifications"
							accessibilityRole="button"
							onPress={handleViewAll}
							style={styles.notificationViewAll}
						>
							<Text style={styles.notificationViewAllText}>View all</Text>
						</NEButton>
					</Pressable>
				</Pressable>
			</Modal>
		</>
	);
}
