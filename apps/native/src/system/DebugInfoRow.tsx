import {StyleSheet, Text, View} from 'react-native';

export function DebugInfoRow({label, value}: {label: string; value: string}) {
	return (
		<View style={styles.infoRow}>
			<Text style={styles.labelText}>{label}</Text>
			<Text selectable style={styles.valueText}>
				{value}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	infoRow: {gap: 4, borderTopColor: '#f1f3f5', borderTopWidth: 1, paddingTop: 10},
	labelText: {color: '#6c757d', fontSize: 12, fontWeight: '600'},
	valueText: {color: '#212529', fontSize: 14, fontWeight: '500'},
});
