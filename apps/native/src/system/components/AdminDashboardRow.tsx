import {NEButton} from '@northernexplorer/ui';
import {ComponentProps} from 'react';
import {Ionicons} from '@expo/vector-icons';
import {StyleSheet, Text, View} from 'react-native';

export type AdminDashboardItem = {
	name: string;
	description: string;
	icon: ComponentProps<typeof Ionicons>['name'];
	amount?: number | string;
	urgent?: boolean;
	onPress: () => void;
};

export function AdminDashboardRow({name, description, icon, amount, urgent = false, onPress}: AdminDashboardItem) {
	return (
		<NEButton
			unstyled
			primitive="pressable"
			accessibilityRole="button"
			accessibilityLabel={`${name}. ${description}${amount !== undefined ? `. ${amount} total` : ''}`}
			style={({pressed}) => [styles.row, pressed && styles.pressed]}
			onPress={onPress}
		>
			<View style={styles.iconContainer}>
				<Ionicons name={icon} size={19} color="#0088cc" />
			</View>
			<View style={styles.copy}>
				<Text style={styles.name}>{name}</Text>
				<Text style={styles.description}>{description}</Text>
			</View>
			{amount !== undefined && (
				<View style={[styles.count, urgent && styles.urgentCount]}>
					<Text style={[styles.countText, urgent && styles.urgentCountText]}>{amount}</Text>
				</View>
			)}
			<Ionicons name="chevron-forward" size={17} color="#9aa3ad" />
		</NEButton>
	);
}

const styles = StyleSheet.create({
	row: {
		minHeight: 68,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		paddingVertical: 10,
	},
	pressed: {
		opacity: 0.65,
	},
	iconContainer: {
		width: 38,
		height: 38,
		borderRadius: 11,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#e8f5fb',
	},
	copy: {
		flex: 1,
		minWidth: 0,
		gap: 2,
	},
	name: {
		color: '#212529',
		fontSize: 14,
		fontWeight: '600',
	},
	description: {
		color: '#6c757d',
		fontSize: 12,
		lineHeight: 17,
	},
	count: {
		minWidth: 34,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 9,
		paddingVertical: 4,
		borderRadius: 12,
		backgroundColor: '#f1f3f5',
	},
	countText: {
		color: '#495057',
		fontSize: 12,
		fontWeight: '700',
	},
	urgentCount: {
		backgroundColor: '#fff0f0',
	},
	urgentCountText: {
		color: '#c92a2a',
	},
});
