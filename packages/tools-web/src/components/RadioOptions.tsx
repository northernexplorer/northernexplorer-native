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
		<View accessibilityRole="radiogroup">
			{options.map(option => (
				<Pressable
					key={option.value}
					accessibilityRole="radio"
					accessibilityLabel={option.label}
					accessibilityState={{checked: value === option.value, disabled}}
					onPress={() => onChange(option.value)}
					disabled={disabled}
					style={styles.option}
				>
					<Text>
						{value === option.value ? '◉' : '○'} {option.label}
					</Text>
				</Pressable>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	option: {paddingVertical: 8},
});
