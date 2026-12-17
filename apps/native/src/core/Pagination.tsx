import {useLocalSearchParams, useRouter} from 'expo-router';
import {NEPagination as ControlledPagination} from '@northernexplorer/tools-web';

type PaginationProps = {
	limit: number;
	itemCount: number;
	totalCount?: number;
	onPageChange?: (page: number) => void;
};

export function Pagination({limit, itemCount, totalCount, onPageChange}: PaginationProps) {
	const router = useRouter();
	const params = useLocalSearchParams<{page?: string}>();

	const rawPage = params.page;
	const currentPage = rawPage ? Math.max(1, parseInt(rawPage, 10) || 1) : 1;

	const handlePageChange = (newPage: number) => {
		router.setParams({
			page: newPage === 1 ? undefined : newPage.toString(),
		});

		onPageChange?.(newPage);
	};

	return (
		<ControlledPagination limit={limit} itemCount={itemCount} totalCount={totalCount} currentPage={currentPage} onPageChange={handlePageChange} />
	);
}
