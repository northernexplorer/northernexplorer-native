import {Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link} from 'expo-router';
import {StatusEnum} from '@northernexplorer/types';
import {Spinner} from '@northernexplorer/tools-web';
import {useState} from 'react';
import {useApiFetch} from '~/core/useApiFetch';

export function Store() {
	const [listWidth, setListWidth] = useState(0);
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', {});
	const columnCount = Math.max(1, Math.min(3, Math.floor((listWidth + 16) / 236)));
	const cardWidth = listWidth > 0 ? (listWidth - 16 * (columnCount - 1)) / columnCount : '100%';

	if (loading) return <Spinner />;

	if (data === null) {
		return (
			<View style={styles.stateContainer}>
				<Text style={styles.emptyMessage}>Products couldn't be loaded.</Text>
				<Pressable onPress={() => void refetch()} accessibilityRole="button">
					<Text style={styles.retryText}>Try again</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<ScrollView contentContainerStyle={styles.container}>
			{data.length === 0 ? (
				<Text style={styles.emptyMessage}>There are no products available right now.</Text>
			) : (
				<View
					style={styles.productList}
					onLayout={({nativeEvent: {layout}}) => {
						setListWidth(currentWidth => (currentWidth === layout.width ? currentWidth : layout.width));
					}}
				>
					{data.map(product => (
						<Link href={`/store/${product.id}`} asChild key={product.id}>
							<Pressable
								style={StyleSheet.flatten([styles.productCard, {width: cardWidth}])}
								accessibilityRole="link"
								accessibilityLabel={`${product.name}, view product details`}
							>
								{product.imageUrl ? (
									<Image
										source={{uri: product.imageUrl}}
										style={styles.productImage}
										resizeMode="cover"
										accessibilityLabel={`${product.name} product image`}
									/>
								) : (
									<View style={[styles.productImage, styles.imagePlaceholder]}>
										<Text style={styles.placeholderText}>Image Coming Soon</Text>
									</View>
								)}
								<View style={styles.productDetails}>
									<Text style={styles.productName}>{product.name}</Text>
									<Text style={styles.productDescription}>{product.description}</Text>
									<Text style={styles.productStatus}>Status: {product.status}</Text>
									{product.status === StatusEnum.InStock && (
										<Text style={styles.inventoryCount}>Items in stock: {product.inventoryCount}</Text>
									)}
									{product.status !== StatusEnum.ComingSoon && (
										<Text style={styles.productPrice}>
											{product.currencyCode} {product.price}
										</Text>
									)}
								</View>
							</Pressable>
						</Link>
					))}
				</View>
			)}
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {
		width: '100%',
		maxWidth: 800,
		alignSelf: 'center',
		paddingHorizontal: 20,
		paddingVertical: 24,
		gap: 16,
	},
	stateContainer: {
		padding: 24,
		alignItems: 'center',
		gap: 12,
	},
	emptyMessage: {
		color: '#64748b',
		fontSize: 16,
		textAlign: 'center',
	},
	retryText: {
		color: '#0088cc',
		fontSize: 15,
		fontWeight: '600',
	},
	productList: {
		width: '100%',
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 16,
	},
	productCard: {
		backgroundColor: '#ffffff',
		borderColor: '#e2e8f0',
		borderRadius: 12,
		borderWidth: 1,
		overflow: 'hidden',
	},
	productImage: {
		width: '100%',
		height: 220,
		backgroundColor: '#f1f5f9',
	},
	imagePlaceholder: {
		alignItems: 'center',
		justifyContent: 'center',
	},
	placeholderText: {
		color: '#64748b',
		fontSize: 14,
	},
	productDetails: {
		padding: 16,
		gap: 8,
	},
	productName: {
		color: '#111827',
		fontSize: 18,
		fontWeight: '700',
	},
	productDescription: {
		color: '#475569',
		fontSize: 14,
		lineHeight: 20,
	},
	productStatus: {
		color: '#475569',
		fontSize: 14,
		fontWeight: '600',
	},
	inventoryCount: {
		color: '#475569',
		fontSize: 14,
	},
	productPrice: {
		color: '#111827',
		fontSize: 16,
		fontWeight: '700',
	},
});
