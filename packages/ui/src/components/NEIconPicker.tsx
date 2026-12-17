import {Ionicons} from '@expo/vector-icons';
import {StyleSheet, View} from 'react-native';
import {NEButton} from './NEButton';

export type IconPickerProps<T extends keyof typeof Ionicons.glyphMap> = {
	icons: readonly T[];
	value: T;
	onChange: (icon: T) => void;
	appearance?: 'light' | 'dark';
};

export function NEIconPicker<T extends keyof typeof Ionicons.glyphMap>({icons, value, onChange, appearance = 'light'}: IconPickerProps<T>) {
	const isDark = appearance === 'dark';

	return (
		<View style={styles.container}>
			{icons.map(icon => {
				const selected = icon === value;
				return (
					<NEButton
						unstyled
						primitive="pressable"
						key={icon}
						style={({pressed}) => [
							styles.option,
							isDark && styles.darkOption,
							selected && (isDark ? styles.darkOptionSelected : styles.optionSelected),
							pressed && styles.optionPressed,
						]}
						onPress={() => onChange(icon)}
						accessibilityRole="button"
						accessibilityLabel={`Choose ${icon.replace('-outline', '')} icon`}
						accessibilityState={{selected}}
					>
						<Ionicons
							name={icon}
							size={20}
							color={selected ? (isDark ? '#38bdf8' : '#0369a1') : isDark ? 'rgba(255, 255, 255, 0.7)' : '#64748b'}
						/>
					</NEButton>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
	},
	option: {
		width: 40,
		height: 40,
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: '#cbd5e1',
		borderRadius: 10,
		backgroundColor: '#ffffff',
	},
	optionSelected: {
		borderColor: '#0284c7',
		backgroundColor: '#f0f9ff',
	},
	darkOption: {
		borderColor: 'rgba(255, 255, 255, 0.15)',
		backgroundColor: 'rgba(255, 255, 255, 0.06)',
	},
	darkOptionSelected: {
		borderColor: '#0284c7',
		backgroundColor: 'rgba(2, 132, 199, 0.2)',
	},
	optionPressed: {
		opacity: 0.7,
	},
});
