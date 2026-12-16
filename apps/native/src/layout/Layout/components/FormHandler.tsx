import {useEffect, useState, ReactNode, createElement} from 'react';
import {Modal, StyleSheet, View} from 'react-native';
import {FormState, formStore} from '~/core/formStore';

export function FormHandler({children}: {children: ReactNode}) {
	const [activeForm, setActiveForm] = useState<FormState['component']>(null);
	const [isVisible, setIsVisible] = useState(false);
	const [modalKey, setModalKey] = useState(0);

	useEffect(() => {
		return formStore.subscribe(newState => {
			if (newState.component) {
				setActiveForm(() => newState.component);
				setModalKey(previous => previous + 1);
				setIsVisible(true);
			} else {
				setIsVisible(false);
			}
		});
	}, []);

	return (
		<View style={styles.container}>
			{children}

			{isVisible && activeForm && (
				<Modal
					key={modalKey}
					transparent
					visible={isVisible}
					animationType="fade"
					statusBarTranslucent
					onRequestClose={() => formStore.clearForm()}
				>
					<View style={styles.overlay}>
						<View style={styles.formBox}>{createElement(activeForm)}</View>
					</View>
				</Modal>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	overlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		justifyContent: 'center',
		alignItems: 'center',
		padding: 24,
		zIndex: 99999,
		elevation: 99999,
	},
	formBox: {
		width: '100%',
		maxWidth: 340,
		backgroundColor: '#1a1a1a',
		borderWidth: 1,
		borderColor: '#333333',
		borderRadius: 16,
		padding: 24,
		shadowColor: '#000',
		shadowOffset: {width: 0, height: 10},
		shadowOpacity: 0.45,
		shadowRadius: 20,
		elevation: 10,
	},
});
