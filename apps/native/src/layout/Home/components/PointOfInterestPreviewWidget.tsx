import {GestureResponderEvent, Pressable} from 'react-native';
import {Link} from 'expo-router';
import {getUrlSafeString} from '@northernexplorer/tools/helpers';
import {PointOfInterestPreview, PreviewProps} from './PointOfInterestPreview';
import {useIsOffline} from '~/core/ConnectivityContext';

export {PointOfInterestPreview} from './PointOfInterestPreview';

type Props = PreviewProps & {
	id: string;
	country?: string | null;
	onPress?: (event: GestureResponderEvent) => void;
};

export function PointOfInterestPreviewWidget({id, country, onPress, ...previewProps}: Props) {
	const {isOffline} = useIsOffline();
	const card = (
		<Pressable disabled={isOffline} onPress={onPress} style={({pressed}) => [{opacity: pressed ? 0.85 : 1}]}>
			<PointOfInterestPreview {...previewProps} />
		</Pressable>
	);

	if (isOffline || onPress) {
		return card;
	}

	return (
		<Link
			href={{
				pathname: '/[country]/[region]/[name]/[id]',
				params: {
					country: getUrlSafeString(country),
					region: getUrlSafeString(previewProps.region),
					id: getUrlSafeString(id),
					name: getUrlSafeString(previewProps.name),
				},
			}}
			asChild
		>
			{card}
		</Link>
	);
}
