import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {RolesEnum} from '@northernexplorer/types';

export function AllUsersSidebar() {
	const router = useRouter();
	const params = useLocalSearchParams<{role?: string}>();
	const role = Object.values(RolesEnum).find(value => value === params.role);

	return (
		<View style={styles.container}>
			<Text style={styles.heading}>Filter by role</Text>
			{[
				{label: 'All', value: undefined},
				{label: RolesEnum.Admin, value: RolesEnum.Admin},
				{label: RolesEnum.FeaturePreview, value: RolesEnum.FeaturePreview},
			].map(filter => (
				<Pressable
					key={filter.label}
					accessibilityRole="button"
					accessibilityState={{selected: role === filter.value}}
					onPress={() => router.setParams({role: filter.value, page: undefined})}
					style={[styles.filterButton, role === filter.value && styles.selectedFilterButton]}
				>
					<Text style={[styles.filterText, role === filter.value && styles.selectedFilterText]}>{filter.label}</Text>
				</Pressable>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flexDirection: 'column',
		gap: 8,
	},
	heading: {
		fontSize: 11,
		fontWeight: '700',
		color: '#94a3b8',
		letterSpacing: 0.8,
		textTransform: 'uppercase',
		marginBottom: 2,
	},
	filterButton: {
		backgroundColor: '#f1f3f5',
		borderRadius: 6,
		paddingVertical: 10,
		paddingHorizontal: 16,
		alignItems: 'center',
		justifyContent: 'center',
	},
	selectedFilterButton: {
		backgroundColor: '#0088cc',
	},
	filterText: {
		color: '#343a40',
		fontSize: 14,
		fontWeight: '600',
		textAlign: 'center',
	},
	selectedFilterText: {
		color: '#ffffff',
	},
});
