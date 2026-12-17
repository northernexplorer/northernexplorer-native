import {useState} from 'react';
import {View, Text, Switch, ScrollView} from 'react-native';
import {Link, Redirect} from 'expo-router';
import {useDispatch} from 'react-redux';
import {NEButton, NEFormField} from '@northernexplorer/ui';
import styles from '~/user/styles';
import {useApiMutation} from '~/core/useApiMutation';
import {setAuthentication} from '~/user/state/authentication/authenticationSlice';
import {useDeviceInfo} from '~/user/Login/useDeviceInfo';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

const initialFormData = {
	username: '',
	password: '',
	rememberMe: false,
};

type FormData = typeof initialFormData;
type FormKeys = keyof FormData;

export function Login() {
	const authentication = useAuthentication();
	const [formData, setFormData] = useState<FormData>(initialFormData);
	const [errors, setErrors] = useState<Partial<Record<FormKeys, string>>>({});
	const dispatch = useDispatch();
	const deviceInfo = useDeviceInfo();

	const {mutate, loading} = useApiMutation('user', 'UserController', 'login');

	const updateField = (key: FormKeys, value: string | boolean) => {
		setFormData(prev => ({...prev, [key]: value}));
		if (errors[key]) {
			setErrors(prev => {
				const next = {...prev};
				delete next[key];
				return next;
			});
		}
	};

	const validateForm = async () => {
		const newErrors: Partial<Record<FormKeys, string>> = {};

		if (!formData.username.trim()) {
			newErrors.username = 'Username or email is required';
		}
		if (formData.password.length < 8) {
			newErrors.password = 'Password must be at least 8 characters';
		}

		setErrors(newErrors);

		if (Object.keys(newErrors).length === 0) {
			await handleSubmit();
		}
	};

	const handleSubmit = async () => {
		const identifier = formData.username.trim().toLowerCase();
		const response = await mutate({login: {password: formData.password, identifier}, device: deviceInfo});
		if (response) {
			dispatch(setAuthentication(response));
		}
	};

	if (authentication) return <Redirect href={`/user/${authentication.username}`} />;

	return (
		<ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
			<NEFormField
				fieldName="username"
				label="Username or Email"
				placeholder="Username or Email"
				value={formData.username}
				updateField={updateField}
				error={errors.username}
				loading={loading}
				autoComplete="username"
				textContentType="username"
				importantForAutofill="yes"
			/>

			<NEFormField
				fieldName="password"
				label="Password"
				placeholder="Password"
				value={formData.password}
				updateField={updateField}
				error={errors.password}
				loading={loading}
				secureTextEntry
				autoComplete="password"
				textContentType="password"
				importantForAutofill="yes"
			/>

			<View style={styles.rememberRow}>
				<Text style={styles.label}>Remember Me</Text>
				<Switch value={formData.rememberMe} onValueChange={val => updateField('rememberMe', val)} disabled={loading} />
			</View>

			<NEButton unstyled primitive="pressable" style={[styles.button, loading && {opacity: 0.6}]} onPress={validateForm} disabled={loading}>
				<Text style={styles.buttonText}>{loading ? 'Signing In...' : 'Sign In'}</Text>
			</NEButton>

			<Link href="/user/forgot-password" asChild>
				<NEButton unstyled primitive="pressable" disabled={loading}>
					<Text style={styles.link}>Forgot Password?</Text>
				</NEButton>
			</Link>

			<Link href="/user/register" asChild>
				<NEButton unstyled primitive="pressable" disabled={loading}>
					<Text style={styles.link}>Create Account</Text>
				</NEButton>
			</Link>
		</ScrollView>
	);
}
