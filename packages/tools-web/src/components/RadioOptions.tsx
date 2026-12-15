import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

interface Props<T extends string> {
	options: {label: string; value: T}[];
	value: T | null;
	onChange: (value: T) => void;
	disabled?: boolean;
}

export function RadioOptions<T extends string>({options, value, onChange, disabled = false}: Props<T>) {
	return (
		<View accessibilityRole="radiogroup" style={styles.group}>
			{options.map(option => (
				<Pressable
					key={option.value}
					accessibilityRole="radio"
					accessibilityLabel={option.label}
					accessibilityState={{checked: value === option.value, disabled}}
					onPress={() => onChange(option.value)}
					disabled={disabled}
					style={({pressed}) => [
						styles.option,
						!disabled && styles.clickable,
						value === option.value && styles.selected,
						pressed && styles.interactive,
						disabled && styles.disabled,
					]}
				>
					<View style={[styles.radio, value === option.value && styles.radioSelected]}>
						{value === option.value && <View style={styles.dot} />}
					</View>
					<Text style={styles.label}>{option.label}</Text>
				</Pressable>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	group: {gap: 8},
	option: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		padding: 14,
		borderWidth: 1,
		borderColor: '#aaa',
		borderRadius: 8,
		backgroundColor: '#fff',
	},
	clickable: {cursor: 'pointer'},
	selected: {borderColor: '#0088cc', backgroundColor: 'rgba(0, 136, 204, 0.08)'},
	interactive: {borderColor: '#0088cc', backgroundColor: 'rgba(0, 136, 204, 0.08)'},
	disabled: {opacity: 0.5},
	radio: {width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#666', alignItems: 'center', justifyContent: 'center'},
	radioSelected: {borderColor: '#0088cc'},
	dot: {width: 10, height: 10, borderRadius: 5, backgroundColor: '#0088cc'},
	label: {fontSize: 16, color: '#222'},
});
