import React from 'react';
import {StyleSheet, Text} from 'react-native';

export function Store() {
	return <Text style={styles.message}>Coming soon</Text>;
}

const styles = StyleSheet.create({
	message: {
		color: '#1a1a1a',
		fontSize: 16,
		textAlign: 'center',
	},
});
