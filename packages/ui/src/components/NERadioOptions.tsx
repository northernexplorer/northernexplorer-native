import {StyleSheet, Text, View} from 'react-native';
import {NEButton} from './NEButton';

interface Props<T extends string> {
	options: {label: string; value: T}[];
	value: T | null;
	onChange: (value: T) => void;
	disabled?: boolean;
	accessibilityLabel?: string;
	variant?: 'card' | 'plain';
}

export function NERadioOptions<T extends string>({options, value, onChange, disabled = false, accessibilityLabel, variant = 'card'}: Props<T>) {
	return (
		<View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.group}>
			{options.map(option => (
				<NEButton
					unstyled
					primitive="pressable"
					key={option.value}
					accessibilityRole="radio"
					accessibilityLabel={option.label}
					accessibilityState={{checked: value === option.value, disabled}}
					onPress={() => onChange(option.value)}
					disabled={disabled}
					style={({pressed}) => [
						variant === 'plain' ? styles.plainOption : styles.option,
						!disabled && styles.clickable,
						variant === 'card' && value === option.value && styles.selected,
						variant === 'card' && pressed && styles.interactive,
						variant === 'plain' && pressed && styles.plainInteractive,
						disabled && styles.disabled,
					]}
				>
					<View
						style={[
							styles.radio,
							variant === 'plain' && styles.plainRadio,
							value === option.value && (variant === 'plain' ? styles.plainRadioSelected : styles.radioSelected),
						]}
					>
						{value === option.value && <View style={variant === 'plain' ? styles.plainDot : styles.dot} />}
					</View>
					<Text style={[styles.label, variant === 'plain' && styles.plainLabel]}>{option.label}</Text>
				</NEButton>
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
	plainOption: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6},
	clickable: {cursor: 'pointer'},
	selected: {borderColor: '#0088cc', backgroundColor: 'rgba(0, 136, 204, 0.08)'},
	interactive: {borderColor: '#0088cc', backgroundColor: 'rgba(0, 136, 204, 0.08)'},
	plainInteractive: {opacity: 0.7},
	disabled: {opacity: 0.5},
	radio: {width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#666', alignItems: 'center', justifyContent: 'center'},
	plainRadio: {width: 18, height: 18, borderRadius: 9, borderColor: '#94a3b8'},
	radioSelected: {borderColor: '#0088cc'},
	plainRadioSelected: {borderColor: '#38bdf8'},
	dot: {width: 10, height: 10, borderRadius: 5, backgroundColor: '#0088cc'},
	plainDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#38bdf8'},
	label: {fontSize: 16, color: '#222'},
	plainLabel: {fontSize: 14, color: '#e2e8f0'},
});
