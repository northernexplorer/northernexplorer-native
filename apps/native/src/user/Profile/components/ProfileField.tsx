import {ReactNode} from 'react';
import {StyleSheet, Text, View} from 'react-native';

type FieldProps = {
	label: string;
	value: ReactNode;
};

export function ProfileField({label, value}: FieldProps) {
	return (
		<View style={styles.field}>
			<Text style={styles.label}>{label}</Text>
			<Text style={styles.value}>{value}</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	field: {
		minHeight: 48,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
		paddingVertical: 10,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#edf0f2',
	},
	label: {
		flexShrink: 0,
		color: '#6c757d',
		fontSize: 13,
		fontWeight: '500',
	},
	value: {
		flex: 1,
		color: '#212529',
		fontSize: 14,
		fontWeight: '600',
		textAlign: 'right',
	},
});
