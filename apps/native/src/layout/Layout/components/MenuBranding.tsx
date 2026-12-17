import {Link} from 'expo-router';
import {Text, View} from 'react-native';
import {NEButton, NEImageView} from '@northernexplorer/ui';
import logo from '../../../../assets/images/logo.png';
import {styles} from '~/layout/Layout/styles';

interface Props {
	isDrawer: boolean;
	setIsMenuOpen: (isOpen: boolean) => void;
}

export function MenuBranding({isDrawer, setIsMenuOpen}: Props) {
	return (
		<Link href="/" asChild>
			<NEButton unstyled primitive="pressable" onPress={() => setIsMenuOpen(false)} style={styles.brandContainer}>
				<NEImageView source={logo} style={isDrawer ? styles.drawerLogo : styles.logo} resizeMode="contain" />
				<View style={styles.brandTextContainer}>
					<Text style={styles.brandText}>Northern Explorer</Text>
					{__DEV__ && <Text style={styles.developmentText}>Development</Text>}
				</View>
			</NEButton>
		</Link>
	);
}
