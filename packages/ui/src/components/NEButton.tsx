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

export type ButtonType = 'primary' | 'secondary' | 'negative';

type SharedButtonProps = {
	label?: string;
	loading?: boolean;
	textStyle?: StyleProp<TextStyle>;
	unstyled?: boolean;
	type?: ButtonType;
};

export type ButtonProps = SharedButtonProps & (({primitive: 'pressable'} & PressableProps) | ({primitive?: 'opacity'} & TouchableOpacityProps));

export function NEButton({
	primitive,
	label,
	children,
	loading = false,
	disabled = false,
	unstyled = false,
	type = 'primary',
	textStyle,
	accessibilityState,
	style,
	...props
}: ButtonProps) {
	const isDisabled = disabled || loading;
	const content = loading ? (
		<ActivityIndicator color={unstyled ? '#FFFFFF' : buttonColors[type].text} />
	) : (
		(children ??
		(label != null && <Text style={[!unstyled && styles.text, !unstyled && {color: buttonColors[type].text}, textStyle]}>{label}</Text>))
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
								{backgroundColor: buttonColors[type].background},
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
			style={[
				!unstyled && styles.button,
				!unstyled && {backgroundColor: buttonColors[type].background},
				style as TouchableOpacityProps['style'],
				!unstyled && isDisabled && styles.disabledButton,
			]}
		>
			{typeof content === 'function' ? null : content}
		</TouchableOpacity>
	);
}

const buttonColors: Record<ButtonType, {background: string; text: string}> = {
	primary: {background: '#0088cc', text: '#FFFFFF'},
	secondary: {background: '#E5E5EA', text: '#3A3A3C'},
	negative: {background: '#ef4444', text: '#FFFFFF'},
};

const styles = StyleSheet.create({
	button: {paddingVertical: 14, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row'},
	text: {fontSize: 16, fontWeight: '600'},
	disabledButton: {opacity: 0.6},
});
