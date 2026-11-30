import React, {useCallback, useRef} from 'react';
import {Text, View} from 'react-native';
import {useDispatch} from 'react-redux';
import {useFocusEffect} from 'expo-router';
import styles from '~/user/styles';
import {useApiMutation} from '~/core/useApiMutation';
import {clearAuthentication} from '~/user/state/authentication/authenticationSlice';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {clearSubscription} from '~/user/state/subscription';

export function Logout() {
	const dispatch = useDispatch();
	const auth = useAuthentication();
	const {mutate} = useApiMutation('user', 'UserController', 'logout');
	const authRef = useRef(auth);
	const mutateRef = useRef(mutate);
	authRef.current = auth;
	mutateRef.current = mutate;

	useFocusEffect(
		useCallback(() => {
			const refreshToken = authRef.current?.refreshToken;
			if (refreshToken) {
				void mutateRef.current({refreshToken}, {anonymous: true}).catch(error => console.error('Server logout failed:', error));
			}
			dispatch(clearAuthentication());
			dispatch(clearSubscription());
		}, [dispatch]),
	);

	return (
		<View style={{flex: 1}}>
			<Text style={[styles.label, {textAlign: 'center', fontSize: 16}]}>You have been successfully logged out.</Text>
		</View>
	);
}
