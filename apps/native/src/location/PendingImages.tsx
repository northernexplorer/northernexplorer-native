import {useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {NESpinner as Spinner} from '@northernexplorer/tools-web';
import {Pagination} from '~/core/Pagination';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {PhotoGridItem} from '~/location/PointOfInterestDetails/components/PhotoGridItem';
import {PhotoPreviewModal} from '~/location/PointOfInterestDetails/components/PhotoPreviewModal';

const limit = 20;
const gridGap = 12;

export function PendingImages() {
	const authentication = useAuthentication();
	const params = useLocalSearchParams<{page?: string}>();
	const page = params.page ? parseInt(params.page, 10) : 1;
	const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
	const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
	const [approvingImageId, setApprovingImageId] = useState<string | null>(null);
	const [gridWidth, setGridWidth] = useState(0);

	const offset = (page - 1) * limit;

	const {
		data: images,
		loading,
		refetch,
	} = useApiFetch('location', 'ImageController', 'getPending', {
		limit,
		offset,
	});
	const {data: result, refetch: refetchTotal} = useApiFetch('location', 'ImageController', 'getPendingPaginated', {limit, offset});
	const {mutate: approveMutation} = useApiMutation('location', 'ImageController', 'approve');
	const {mutate: rejectMutation} = useApiMutation('location', 'ImageController', 'reject');

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
	if (loading) return <Spinner />;

	const currentUserId = authentication.userId;
	const isAdmin = authentication.roles.includes(RolesEnum.Admin);
	const selectedImage = selectedImageIndex !== null ? images?.[selectedImageIndex] : null;
	const columns = gridWidth >= 1024 ? 5 : gridWidth >= 640 ? 4 : 3;
	const itemWidth = Math.floor((gridWidth - gridGap * (columns - 1)) / columns);

	const handleNextOrCloseIndex = () => {
		if (selectedImageIndex !== null && images) {
			if (images.length <= 1) {
				setSelectedImageIndex(null);
			} else if (selectedImageIndex >= images.length - 1) {
				setSelectedImageIndex(images.length - 2);
			}
		}
	};

	const handleApproveImage = async (imageId: string) => {
		setApprovingImageId(imageId);
		try {
			await approveMutation({id: imageId});
			await refetch();
			await refetchTotal();
			handleNextOrCloseIndex();
		} finally {
			setApprovingImageId(null);
		}
	};

	const handleRejectImage = async (imageId: string) => {
		setDeletingImageId(imageId);
		try {
			await rejectMutation({id: imageId});
			await refetch();
			await refetchTotal();
			handleNextOrCloseIndex();
		} finally {
			setDeletingImageId(null);
		}
	};

	return (
		<View style={styles.container}>
			<View style={styles.grid} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>
				{gridWidth > 0 &&
					images?.map((image, index) => (
						<PhotoGridItem
							key={image.id}
							image={image}
							isMine={image.user.id === currentUserId}
							onSelect={() => setSelectedImageIndex(index)}
							style={{width: itemWidth}}
						/>
					))}
			</View>
			{!images ||
				(images.length === 0 && (
					<View style={styles.emptyContainer}>
						<Ionicons name="images-outline" size={48} color="#adb5bd" />
						<Text style={styles.emptyText}>No pending images awaiting moderation.</Text>
					</View>
				))}

			<Pagination limit={limit} itemCount={images?.length || 0} totalCount={result?.totalCount} />

			{selectedImage && selectedImageIndex !== null && (
				<PhotoPreviewModal
					selectedImageId={selectedImage.id}
					selectedIndex={selectedImageIndex}
					totalImages={images?.length || 0}
					currentUserId={currentUserId}
					isAdmin={isAdmin}
					deletingImageId={deletingImageId}
					approvingImageId={approvingImageId}
					onClose={() => setSelectedImageIndex(null)}
					onPrevious={() => setSelectedImageIndex(prev => (prev !== null && prev > 0 ? prev - 1 : prev))}
					onNext={() => setSelectedImageIndex(prev => (prev !== null && prev < (images?.length || 0) - 1 ? prev + 1 : prev))}
					onDelete={handleRejectImage}
					onApprove={handleApproveImage}
					onReject={handleRejectImage}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	grid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: gridGap,
		paddingBottom: 24,
	},
	emptyContainer: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 48,
		gap: 12,
	},
	emptyText: {
		fontSize: 14,
		color: '#6c757d',
		textAlign: 'center',
	},
});
