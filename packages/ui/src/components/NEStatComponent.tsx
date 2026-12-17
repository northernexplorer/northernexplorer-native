import {Ionicons} from '@expo/vector-icons';
import {StyleSheet, Text, View} from 'react-native';
import {NEButton} from './NEButton';

interface StatComponentProps {
	name: string;
	icon: keyof typeof Ionicons.glyphMap;
	amount?: number | string;
	iconBackgroundColor: string;
	iconColor: string;
	onPress: () => void;
	urgent?: boolean;
}

export function NEStatComponent({name, icon, amount, iconBackgroundColor, iconColor, onPress, urgent = false}: StatComponentProps) {
	return (
		<NEButton
			unstyled
			primitive="pressable"
			style={({pressed}) => [styles.card, urgent && styles.cardUrgent, pressed && styles.cardPressed]}
			onPress={onPress}
		>
			{urgent && <View style={styles.badgeDot} />}
			<View style={[styles.iconBadge, {backgroundColor: iconBackgroundColor}]}>
				<Ionicons name={icon} size={24} color={iconColor} />
			</View>
			{amount !== undefined && <Text style={styles.statValue}>{amount}</Text>}
			<Text style={styles.statLabel}>{name}</Text>
		</NEButton>
	);
}

const styles = StyleSheet.create({
	card: {
		flex: 1,
		minWidth: '45%',
		backgroundColor: '#ffffff',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#e9ecef',
		position: 'relative',
		shadowColor: '#000',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.05,
		shadowRadius: 8,
		elevation: 2,
	},
	cardUrgent: {
		borderColor: '#f59e0b',
		borderWidth: 1.5,
		backgroundColor: '#fffcf5',
	},
	badgeDot: {
		position: 'absolute',
		top: 12,
		right: 12,
		width: 10,
		height: 10,
		borderRadius: 5,
		backgroundColor: '#ef4444',
	},
	cardPressed: {
		opacity: 0.7,
		transform: [{scale: 0.98}],
	},
	iconBadge: {
		width: 44,
		height: 44,
		borderRadius: 12,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12,
	},
	statValue: {
		fontSize: 26,
		fontWeight: '700',
		color: '#212529',
	},
	statLabel: {
		fontSize: 13,
		fontWeight: '500',
		color: '#6c757d',
		marginTop: 2,
	},
});
