import {Dispatch, SetStateAction, CSSProperties} from 'react';
import {Marker} from 'react-map-gl/maplibre';
import {ImageHeaderType, PointOfInterestType, SiteDifficultyEnum} from '@northernexplorer/types';
import {getImageUrl} from '@northernexplorer/tools/helpers';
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

export function MapMarkerWeb({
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
			longitude={longitude}
			latitude={latitude}
			anchor="bottom"
			onClick={e => {
				e.originalEvent.stopPropagation();
				if (setSelectedSite) {
					if (selectedSite && selectedSite.id === site.id) {
						setSelectedSite(null);
					} else {
						setSelectedSite(site);
					}
				}
			}}
		>
			<div style={{...styles.markerContainer, width: markerSize, height: markerSize}}>
				<div
					style={{
						...styles.iconCircle,
						width: markerSize,
						height: markerSize,
						border: `2px ${isDraft ? 'dashed' : 'solid'} ${isSaved ? '#0088cc' : isDraft ? '#e65100' : isLocked ? '#e67e22' : '#FFFFFF'}`,
						backgroundColor: isLocked ? '#fff5ec' : '#FFFFFF',
						opacity: isDraft ? 0.85 : 1,
					}}
					title={isLocked ? 'Sign in or upgrade your account to view site details' : undefined}
				>
					{isLocked ? (
						<svg width={markerSize * 0.45} height={markerSize * 0.45} viewBox="0 0 24 24" fill="#e67e22">
							{/* Lock Icon */}
							<path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
						</svg>
					) : (
						<img
							src={getImageUrl({
								path: image.url,
								size: 'thumbnail',
								cdn: config.CONTENT_DELIVERY_NETWORK,
								processed: image.processed,
							})}
							alt={site.name || 'Marker image'}
							style={styles.image}
						/>
					)}

					{isDraft && <div style={styles.draftBadge}>DRAFT</div>}
				</div>
				{isSaved && (
					<div aria-label="Saved to a list" style={styles.savedBookmark}>
						<svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true">
							<path fill="#0088cc" d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
						</svg>
					</div>
				)}
			</div>
		</Marker>
	);
}

const styles: Record<string, CSSProperties> = {
	markerContainer: {
		position: 'relative',
	},
	savedBookmark: {
		position: 'absolute',
		top: -5,
		right: -5,
		width: 18,
		height: 18,
		borderRadius: '50%',
		backgroundColor: '#ffffff',
		border: '1px solid #0088cc',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 2,
	},
	iconCircle: {
		position: 'relative',
		borderRadius: '50%',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
		cursor: 'pointer',
		overflow: 'hidden',
	},
	image: {
		width: '100%',
		height: '100%',
		objectFit: 'cover',
	},
	draftBadge: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		backgroundColor: '#e65100',
		color: '#FFFFFF',
		fontSize: '8px',
		fontWeight: 'bold',
		textAlign: 'center',
		padding: '1px 0',
		textTransform: 'uppercase',
		lineHeight: '1',
		whiteSpace: 'nowrap',
		zIndex: 1,
	},
};
