import React from 'react';
import {Ionicons} from '@expo/vector-icons';
import {Pressable, StyleSheet, View} from 'react-native';
import {POINT_OF_INTEREST_LIST_ICONS, PointOfInterestListIcon} from '@northernexplorer/types';

export type IconPickerProps = {
	value: PointOfInterestListIcon;
	onChange: (icon: PointOfInterestListIcon) => void;
};

export function IconPicker({value, onChange}: IconPickerProps) {
	return (
		<View style={styles.container}>
			{POINT_OF_INTEREST_LIST_ICONS.map(icon => {
				const selected = icon === value;
				return (
					<Pressable
						key={icon}
						style={({pressed}) => [styles.option, selected && styles.optionSelected, pressed && styles.optionPressed]}
						onPress={() => onChange(icon)}
						accessibilityRole="button"
						accessibilityLabel={`Choose ${icon.replace('-outline', '')} icon`}
						accessibilityState={{selected}}
					>
						<Ionicons name={icon} size={20} color={selected ? '#0369a1' : '#64748b'} />
					</Pressable>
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
	optionPressed: {
		opacity: 0.7,
	},
});
