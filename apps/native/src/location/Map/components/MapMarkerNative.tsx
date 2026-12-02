import React, {Dispatch, SetStateAction} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {Marker} from '@maplibre/maplibre-react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {ImageHeaderType, PointOfInterestType, SiteDifficultyEnum} from '@northernexplorer/types';
import {getImageUrl} from '@northernexplorer/tools-web';
import {config} from '~/config';
import {hasSiteDifficultyAccess} from '~/location/lib/siteDifficulty';

interface Props {
	site: PointOfInterestType;
	longitude: number;
	latitude: number;
	selectedSite?: PointOfInterestType | null;
	setSelectedSite?: Dispatch<SetStateAction<PointOfInterestType | null>>;
	size?: number;
	image: ImageHeaderType;
	difficulty?: SiteDifficultyEnum;
	canAccessRemoteDifficulty?: boolean;
	isSaved?: boolean;
}

export function MapMarkerNative({
	site,
	longitude,
	latitude,
	selectedSite,
	setSelectedSite,
	size,
	image,
	difficulty,
	canAccessRemoteDifficulty = false,
	isSaved = false,
}: Props) {
	const isDraft = site.status === 'Draft';
	const markerSize = size || 48;

	const isLocked = !hasSiteDifficultyAccess(difficulty, canAccessRemoteDifficulty);

	return (
		<Marker
			key={site.id}
			lngLat={[longitude, latitude]}
			anchor="bottom"
			onPress={e => {
				e.stopPropagation();
				if (setSelectedSite) {
					if (selectedSite && selectedSite.id === site.id) {
						setSelectedSite(null);
					} else {
						setSelectedSite(site);
					}
				}
			}}
		>
			<View style={[styles.markerContainer, {width: markerSize, height: markerSize}]}>
				<View
					style={[
						styles.iconCircle,
						{
							width: markerSize,
							height: markerSize,
							borderRadius: markerSize / 2,
							borderColor: isSaved ? '#0088cc' : isDraft ? '#e65100' : isLocked ? '#e67e22' : '#FFFFFF',
							borderStyle: isDraft ? 'dashed' : 'solid',
							backgroundColor: isLocked ? '#fff5ec' : '#FFFFFF',
							opacity: isDraft ? 0.85 : 1,
						},
					]}
				>
					{isLocked ? (
						<MaterialCommunityIcons name="lock" size={markerSize * 0.45} color="#e67e22" />
					) : (
						<Image
							source={{
								uri: getImageUrl({
									path: image.url,
									size: 'thumbnail',
									cdn: config.CONTENT_DELIVERY_NETWORK,
									processed: image.processed,
								}),
							}}
							style={styles.image}
							resizeMode="cover"
						/>
					)}

					{isDraft && (
						<View style={styles.draftBadge}>
							<Text style={styles.draftText}>DRAFT</Text>
						</View>
					)}
				</View>
				{isSaved && (
					<View style={styles.savedBookmark}>
						<MaterialCommunityIcons name="bookmark" size={11} color="#0088cc" />
					</View>
				)}
			</View>
		</Marker>
	);
}

const styles = StyleSheet.create({
	markerContainer: {
		position: 'relative',
	},
	savedBookmark: {
		position: 'absolute',
		top: -5,
		right: -5,
		width: 18,
		height: 18,
		borderRadius: 9,
		backgroundColor: '#ffffff',
		borderWidth: 1,
		borderColor: '#0088cc',
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 2,
	},
	iconCircle: {
		borderWidth: 2,
		justifyContent: 'center',
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: {width: 0, height: 2},
		shadowOpacity: 0.3,
		shadowRadius: 4,
		elevation: 4,
		position: 'relative',
		overflow: 'hidden',
	},
	image: {
		width: '100%',
		height: '100%',
	},
	draftBadge: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		backgroundColor: '#e65100',
		paddingVertical: 1,
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 1,
	},
	draftText: {
		color: '#FFFFFF',
		fontSize: 8,
		fontWeight: 'bold',
		textTransform: 'uppercase',
		includeFontPadding: false,
	},
});
