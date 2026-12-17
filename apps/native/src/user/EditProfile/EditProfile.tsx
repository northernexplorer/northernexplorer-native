import {useEffect, useState} from 'react';
import {ScrollView, Text} from 'react-native';
import {Link, Redirect, router, useLocalSearchParams} from 'expo-router';
import {NEButton, NEDateField, NEDropdownField, NEFormField, NESpinner} from '@northernexplorer/ui';
import {GenderEnum, RolesEnum} from '@northernexplorer/types';
import {AvatarUpload} from './components/AvatarUpload';
import styles from '~/user/styles';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useApiMutation} from '~/core/useApiMutation';
import {useApiFetch} from '~/core/useApiFetch';
import {isValidEmail} from '~/user/isValidEmail';

type RouteParams = {
	username: string;
};

interface ProfileFormFields {
	firstName: string;
	lastName: string;
	username: string;
	email: string;
	userId: string;
	birthday: Date;
	gender: GenderEnum;
	isActive: boolean;
	createdAt: Date;
}

type FormKeys = keyof ProfileFormFields;

const genderOptions = [
	{label: 'Male', value: GenderEnum.MALE},
	{label: 'Female', value: GenderEnum.FEMALE},
	{label: 'Other', value: GenderEnum.OTHER},
];

export function EditProfile() {
	const authentication = useAuthentication();

	const {username} = useLocalSearchParams<RouteParams>();
	const isOwner = authentication?.username === username;
	const isAdmin = authentication?.roles?.includes(RolesEnum.Admin) ?? false;

	const [errors, setErrors] = useState<Partial<Record<FormKeys, string>>>({});
	const [submissionError, setSubmissionError] = useState<string | null>(null);

	const {data, loading} = useApiFetch('user', 'UserController', 'getByUsername', {
		username,
	});

	const {mutate, loading: mutationLoading} = useApiMutation('user', 'UserController', 'editProfile');

	const [formData, setFormData] = useState<ProfileFormFields>({
		firstName: '',
		lastName: '',
		username: '',
		email: '',
		userId: '',
		birthday: new Date(),
		gender: GenderEnum.MALE,
		isActive: true,
		createdAt: new Date(),
	});

	useEffect(() => {
		if (data) {
			setFormData({
				firstName: data.firstName,
				lastName: data.lastName,
				username: data.username,
				email: data.email,
				userId: data.id,
				birthday: new Date(data.birthday),
				gender: data.gender,
				isActive: data.isActive,
				createdAt: new Date(data.createdAt),
			});
		}
	}, [data]);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isOwner && !isAdmin) return <Redirect href="404" />;
	if (loading || !data) return <NESpinner />;

	const updateField = (key: FormKeys, value: unknown) => {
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
		setSubmissionError(null);

		if (formData.firstName.trim().length < 2) newErrors.firstName = 'First name is too short';
		if (formData.lastName.trim().length < 2) newErrors.lastName = 'Last name is too short';
		if (formData.username.trim().length < 6) {
			newErrors.username = 'Username must be at least 6 characters';
		}
		if (!isValidEmail(formData.email)) newErrors.email = 'Invalid email address';

		setErrors(newErrors);

		if (Object.keys(newErrors).length === 0) {
			await handleSubmit();
		}
	};

	const handleSubmit = async () => {
		const {isActive, createdAt, ...profileFields} = formData;
		const params = isAdmin ? {...profileFields, isActive, createdAt} : profileFields;
		const response = await mutate(params);

		if (response?.success) {
			router.replace({pathname: '/user/[username]', params: {username: formData.username, tab: 'details'}});
		}
	};

	return (
		<ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
			{submissionError && <Text style={[styles.errorText, {textAlign: 'center', marginVertical: 10}]}>{submissionError}</Text>}

			{isOwner && <AvatarUpload username={username} initialAvatar={data.avatar} />}

			<NEFormField
				fieldName="firstName"
				label="First Name"
				placeholder="First Name"
				value={formData.firstName}
				updateField={updateField}
				error={errors.firstName}
				loading={mutationLoading}
			/>

			<NEFormField
				fieldName="lastName"
				label="Last Name"
				placeholder="Last Name"
				value={formData.lastName}
				updateField={updateField}
				error={errors.lastName}
				loading={mutationLoading}
			/>

			<NEFormField
				fieldName="username"
				label="Username"
				placeholder="Username"
				value={formData.username}
				updateField={updateField}
				error={errors.username}
				loading={mutationLoading}
			/>

			<NEFormField
				fieldName="email"
				label="Email Address"
				placeholder="Email Address"
				value={formData.email}
				updateField={updateField}
				error={errors.email}
				loading={mutationLoading}
			/>

			<NEDateField
				fieldName="birthday"
				label="Birthday"
				value={formData.birthday}
				updateField={updateField}
				error={errors.birthday}
				loading={mutationLoading}
			/>

			<NEDropdownField
				fieldName="gender"
				label="Gender"
				value={formData.gender}
				options={genderOptions}
				updateField={updateField}
				error={errors.gender}
				loading={mutationLoading}
			/>

			{isAdmin && (
				<>
					<NEDropdownField
						fieldName="isActive"
						label="Status"
						value={formData.isActive}
						options={[
							{label: 'Active', value: true},
							{label: 'Inactive', value: false},
						]}
						updateField={updateField}
						loading={mutationLoading}
					/>
					<NEDateField
						fieldName="createdAt"
						label="Registered On"
						value={formData.createdAt}
						updateField={updateField}
						loading={mutationLoading}
					/>
				</>
			)}

			<NEButton
				unstyled
				primitive="pressable"
				style={[styles.button, mutationLoading && {opacity: 0.6}]}
				onPress={validateForm}
				disabled={mutationLoading}
			>
				<Text style={styles.buttonText}>{mutationLoading ? 'Saving Changes...' : 'Save Changes'}</Text>
			</NEButton>

			<Link href={`/user/${username}`} asChild>
				<NEButton unstyled primitive="pressable" style={styles.secondaryButton} disabled={mutationLoading}>
					<Text style={styles.secondaryButtonText}>Cancel</Text>
				</NEButton>
			</Link>
		</ScrollView>
	);
}
