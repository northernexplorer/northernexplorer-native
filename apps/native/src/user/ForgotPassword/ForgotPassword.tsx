import {useState} from 'react';
import {Text, ScrollView} from 'react-native';
import {Link, router} from 'expo-router';
import {NEButton, NEFormField} from '@northernexplorer/ui';
import styles from '~/user/styles';
import {useApiMutation} from '~/core/useApiMutation';

const initialFormData = {
	email: '',
};

type FormData = typeof initialFormData;
type FormKeys = keyof FormData;

export function ForgotPassword() {
	const [formData, setFormData] = useState<FormData>(initialFormData);
	const [errors, setErrors] = useState<Partial<Record<FormKeys, string>>>({});

	const {mutate, loading} = useApiMutation('user', 'UserController', 'forgotPassword');

	const updateField = (key: FormKeys, value: string) => {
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

		const trimmedEmail = formData.email.trim();
		if (!trimmedEmail) {
			newErrors.email = 'Email is required';
		} else if (!trimmedEmail.includes('@')) {
			newErrors.email = 'Invalid email address';
		}

		setErrors(newErrors);

		if (Object.keys(newErrors).length === 0) {
			await handleSubmit();
		}
	};

	const handleSubmit = async () => {
		const response = await mutate(formData);
		if (response?.success) {
			router.replace('/user/email-reset-confirmation');
		}
	};

	return (
		<ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
			<Text style={styles.description}>
				Enter the email address associated with your account and we'll send you instructions to reset your password.
			</Text>

			{/* Email Field using FormField */}
			<NEFormField
				fieldName="email"
				label="Email Address"
				placeholder="Email Address"
				value={formData.email}
				updateField={updateField}
				error={errors.email}
				loading={loading}
			/>

			{/* Submit Button */}
			<NEButton unstyled primitive="pressable" style={[styles.button, loading && {opacity: 0.6}]} onPress={validateForm} disabled={loading}>
				<Text style={styles.buttonText}>{loading ? 'Sending Link...' : 'Send Reset Link'}</Text>
			</NEButton>

			{/* Navigation Link */}
			<Link href="/user/login" asChild>
				<NEButton unstyled primitive="pressable" disabled={loading}>
					<Text style={styles.link}>Back to Sign In</Text>
				</NEButton>
			</Link>
		</ScrollView>
	);
}
