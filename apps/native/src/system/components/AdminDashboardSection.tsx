import React from 'react';
import {StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {AdminDashboardItem, AdminDashboardRow} from '~/system/components/AdminDashboardRow';

type Props = {
	title: string;
	description: string;
	items: AdminDashboardItem[];
	style?: StyleProp<ViewStyle>;
};

export function AdminDashboardSection({title, description, items, style}: Props) {
	return (
		<View style={[styles.section, style]}>
			<View style={styles.header}>
				<Text style={styles.title}>{title}</Text>
				<Text style={styles.description}>{description}</Text>
			</View>
			<View style={styles.items}>
				{items.map(item => (
					<AdminDashboardRow key={item.name} {...item} />
				))}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	section: {
		width: '100%',
		padding: 20,
		borderRadius: 14,
		borderWidth: 1,
		borderColor: '#dee2e6',
		backgroundColor: '#ffffff',
	},
	header: {
		gap: 4,
		paddingBottom: 14,
		borderBottomWidth: 1,
		borderBottomColor: '#edf0f2',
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
	items: {
		paddingTop: 4,
	},
});
