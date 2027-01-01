import {StyleSheet, Text, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {RolesEnum} from '@northernexplorer/types';
import {NERadioOptions} from '@northernexplorer/ui';
import {formatRoleLabel} from '~/user/roleLabels';

export function AllUsersSidebar() {
	const router = useRouter();
	const params = useLocalSearchParams<{role?: string}>();
	const role = Object.values(RolesEnum).find(value => value === params.role);

	return (
		<View style={styles.container}>
			<Text style={styles.heading}>Filter by role</Text>
			<NERadioOptions
				accessibilityLabel="Filter by role"
				options={[
					{label: 'All', value: ''},
					{label: formatRoleLabel(RolesEnum.Admin), value: RolesEnum.Admin},
					{label: formatRoleLabel(RolesEnum.FeaturePreview), value: RolesEnum.FeaturePreview},
				]}
				value={role ?? ''}
				variant="plain"
				onChange={value => router.setParams({role: value || undefined, page: undefined})}
			/>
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
});
