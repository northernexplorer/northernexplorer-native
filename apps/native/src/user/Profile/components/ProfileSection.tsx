import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

type SectionProps = {
	title: string;
	description?: string;
	headerAccessory?: React.ReactNode;
	children: React.ReactNode;
};

type FieldProps = {
	label: string;
	value: React.ReactNode;
};

export function ProfileSection({title, description, headerAccessory, children}: SectionProps) {
	return (
		<View style={styles.section}>
			<View style={styles.header}>
				<View style={styles.headerCopy}>
					<Text style={styles.title}>{title}</Text>
					{description && <Text style={styles.description}>{description}</Text>}
				</View>
				{headerAccessory}
			</View>
			<View style={styles.content}>{children}</View>
		</View>
	);
}

export function ProfileField({label, value}: FieldProps) {
	return (
		<View style={styles.field}>
			<Text style={styles.label}>{label}</Text>
			<Text style={styles.value}>{value}</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: '100%',
		padding: 20,
		borderWidth: 1,
		borderColor: '#dee2e6',
		borderRadius: 14,
		backgroundColor: '#ffffff',
	},
	header: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 12,
		paddingBottom: 14,
		borderBottomWidth: 1,
		borderBottomColor: '#edf0f2',
	},
	headerCopy: {
		flex: 1,
		minWidth: 0,
		gap: 4,
	},
	title: {
		color: '#212529',
		fontSize: 16,
		fontWeight: '700',
	},
	description: {
		color: '#6c757d',
		fontSize: 12,
		lineHeight: 18,
	},
	content: {
		gap: 0,
		paddingTop: 4,
	},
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
