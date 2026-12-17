import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	TouchableOpacity,
	type PressableProps,
	type StyleProp,
	type TextStyle,
	type TouchableOpacityProps,
} from 'react-native';

type SharedButtonProps = {
	label?: string;
	loading?: boolean;
	textStyle?: StyleProp<TextStyle>;
	unstyled?: boolean;
};

export type ButtonProps = SharedButtonProps & (({primitive: 'pressable'} & PressableProps) | ({primitive?: 'opacity'} & TouchableOpacityProps));

export function NEButton({
	primitive,
	label,
	children,
	loading = false,
	disabled = false,
	unstyled = false,
	textStyle,
	accessibilityState,
	style,
	...props
}: ButtonProps) {
	const isDisabled = disabled || loading;
	const content = loading ? (
		<ActivityIndicator color="#FFFFFF" />
	) : (
		(children ?? (label != null && <Text style={[!unstyled && styles.text, textStyle]}>{label}</Text>))
	);

	if (primitive === 'pressable') {
		const pressableStyle = style as PressableProps['style'];
		return (
			<Pressable
				{...(props as PressableProps)}
				accessibilityRole={props.accessibilityRole ?? 'button'}
				accessibilityLabel={props.accessibilityLabel ?? label}
				accessibilityState={{...accessibilityState, disabled: isDisabled, busy: Boolean(loading)}}
				disabled={isDisabled}
				style={
					unstyled
						? pressableStyle
						: state => [
								styles.button,
								typeof pressableStyle === 'function' ? pressableStyle(state) : pressableStyle,
								isDisabled && styles.disabledButton,
							]
				}
			>
				{content}
			</Pressable>
		);
	}
	return (
		<TouchableOpacity
			{...(props as TouchableOpacityProps)}
			accessibilityRole={props.accessibilityRole ?? 'button'}
			accessibilityLabel={props.accessibilityLabel ?? label}
			accessibilityState={{...accessibilityState, disabled: isDisabled, busy: loading}}
			disabled={isDisabled}
			style={[!unstyled && styles.button, style as TouchableOpacityProps['style'], !unstyled && isDisabled && styles.disabledButton]}
		>
			{typeof content === 'function' ? null : content}
		</TouchableOpacity>
	);
}

const styles = StyleSheet.create({
	button: {paddingVertical: 14, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0088cc'},
	text: {color: '#FFFFFF', fontSize: 16, fontWeight: '600'},
	disabledButton: {opacity: 0.6},
});
