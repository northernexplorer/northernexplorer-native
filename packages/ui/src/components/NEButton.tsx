import {ActivityIndicator, StyleSheet, Text, TouchableOpacity} from 'react-native';
import type {StyleProp, TextStyle, TouchableOpacityProps} from 'react-native';

export interface ButtonProps extends Omit<TouchableOpacityProps, 'children'> {
	label: string;
	loading?: boolean;
	textStyle?: StyleProp<TextStyle>;
}

export function NEButton({label, loading = false, disabled = false, style, textStyle, accessibilityState, ...props}: ButtonProps) {
	const isDisabled = disabled || loading;

	return (
		<TouchableOpacity
			{...props}
			accessibilityRole="button"
			accessibilityLabel={props.accessibilityLabel ?? label}
			accessibilityState={{...accessibilityState, disabled: isDisabled, busy: loading}}
			disabled={isDisabled}
			style={[styles.button, style, isDisabled && styles.disabledButton]}
		>
			{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={[styles.text, textStyle]}>{label}</Text>}
		</TouchableOpacity>
	);
}

const styles = StyleSheet.create({
	button: {paddingVertical: 14, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0088cc'},
	text: {color: '#FFFFFF', fontSize: 16, fontWeight: '600'},
	disabledButton: {opacity: 0.6},
});
