import {View, Text, StyleSheet} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {getPaginationState} from '@northernexplorer/tools';
import {NEButton} from './NEButton';

export type PaginationProps = {
	limit: number;
	itemCount: number;
	totalCount?: number;
	currentPage: number;
	onPageChange: (page: number) => void;
};

export function NEPagination({limit, itemCount, totalCount, currentPage, onPageChange}: PaginationProps) {
	const {totalPages, hasNextPage} = getPaginationState(currentPage, limit, itemCount, totalCount);

	return (
		<View style={styles.container}>
			<NEButton
				unstyled
				accessibilityLabel="Previous page"
				style={[styles.button, currentPage === 1 && styles.disabledButton]}
				onPress={() => currentPage > 1 && onPageChange(currentPage - 1)}
				disabled={currentPage === 1}
			>
				<Ionicons name="chevron-back" size={18} color={currentPage === 1 ? '#94a3b8' : '#0f172a'} />
			</NEButton>

			<View style={styles.pageLabelContainer}>
				<Text style={styles.pageText}>
					Page {currentPage}
					{totalPages !== undefined ? ` of ${totalPages}` : ''}
				</Text>
			</View>

			<NEButton
				unstyled
				accessibilityLabel="Next page"
				style={[styles.button, !hasNextPage && styles.disabledButton]}
				onPress={() => hasNextPage && onPageChange(currentPage + 1)}
				disabled={!hasNextPage}
			>
				<Ionicons name="chevron-forward" size={18} color={!hasNextPage ? '#94a3b8' : '#0f172a'} />
			</NEButton>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		marginVertical: 16,
	},
	button: {
		width: 36,
		height: 36,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#e2e8f0',
		backgroundColor: '#ffffff',
		alignItems: 'center',
		justifyContent: 'center',
	},
	disabledButton: {
		backgroundColor: '#f8fafc',
		borderColor: '#f1f5f9',
	},
	pageLabelContainer: {
		paddingHorizontal: 12,
		height: 36,
		justifyContent: 'center',
		alignItems: 'center',
	},
	pageText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#334155',
	},
});
