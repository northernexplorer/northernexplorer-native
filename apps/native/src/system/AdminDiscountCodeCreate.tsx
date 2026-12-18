import {useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {NEDropdownField, NEFormActions, NEFormField} from '@northernexplorer/ui';
import {DiscountKind, DiscountTarget, RolesEnum} from '@northernexplorer/types';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityContext';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

type Fields = 'code' | 'kind' | 'target' | 'value' | 'limit';
const kindOptions = [
	{label: 'Percentage', value: DiscountKind.Percentage},
	{label: 'Fixed', value: DiscountKind.Fixed},
];
const targetOptions = [
	{label: 'Product', value: DiscountTarget.Product},
	{label: 'Shipping', value: DiscountTarget.Shipping},
];

export function AdminDiscountCodeCreate() {
	const router = useRouter();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const [values, setValues] = useState<Record<Fields, string>>({code: '', kind: '', target: '', value: '', limit: ''});
	const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
	const {mutate, loading} = useApiMutation('store', 'DiscountCodeController', 'create');

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;

	const updateField = (field: Fields, value: string) => {
		setValues(previous => ({...previous, [field]: field === 'code' ? value.toUpperCase() : value}));
		setErrors(previous => ({...previous, [field]: undefined}));
	};

	const handleSubmit = async () => {
		if (loading || isOffline) return;
		const nextErrors: Partial<Record<Fields, string>> = {};
		if (!values.code.trim()) nextErrors.code = 'Code is required.';
		if (!kindOptions.some(option => option.value === values.kind)) nextErrors.kind = 'Select a kind.';
		if (!targetOptions.some(option => option.value === values.target)) nextErrors.target = 'Select a target.';
		const value = Number(values.value);
		if (!/^\d+(\.\d+)?$/.test(values.value.trim()) || !Number.isFinite(value) || value <= 0) nextErrors.value = 'Enter a positive value.';
		else if (values.kind === DiscountKind.Percentage && value > 100) nextErrors.value = 'Percentage cannot exceed 100.';
		const limit = values.limit.trim() ? Number(values.limit) : null;
		if (limit !== null && (!/^\d+$/.test(values.limit.trim()) || !Number.isInteger(limit) || limit < 1 || limit > 2147483647)) {
			nextErrors.limit = 'Enter a positive whole number.';
		}
		if (Object.keys(nextErrors).length) {
			setErrors(nextErrors);
			return;
		}
		const result = await mutate({
			code: values.code.trim(),
			kind: values.kind as DiscountKind,
			target: values.target as DiscountTarget,
			value,
			limit,
		});
		if (result) {
			alertStore.showAlert({message: 'Discount code created successfully.', type: 'success'});
			router.replace('/admin/discount-codes');
		}
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.content}>
			<Text style={styles.heading}>Add Discount Code</Text>
			{isOffline && <Text style={styles.message}>Offline. Reconnect to save changes.</Text>}
			<View style={styles.formGroup}>
				<NEFormField
					fieldName="code"
					label="Code"
					placeholder="Enter a code"
					value={values.code}
					updateField={updateField}
					autoCapitalize="characters"
					error={errors.code}
					loading={loading}
				/>
				<NEDropdownField
					fieldName="kind"
					label="Kind"
					value={values.kind}
					options={kindOptions}
					updateField={updateField}
					error={errors.kind}
					loading={loading}
				/>
				<NEDropdownField
					fieldName="target"
					label="Target"
					value={values.target}
					options={targetOptions}
					updateField={updateField}
					error={errors.target}
					loading={loading}
				/>
				<NEFormField
					fieldName="value"
					label="Value"
					placeholder="e.g. 10"
					value={values.value}
					updateField={updateField}
					error={errors.value}
					loading={loading}
					keyboardType="decimal-pad"
				/>
				<NEFormField
					fieldName="limit"
					label="Usage limit (optional)"
					placeholder="Unlimited"
					value={values.limit}
					updateField={updateField}
					error={errors.limit}
					loading={loading}
					keyboardType="number-pad"
				/>
			</View>
			<NEFormActions
				onCancel={() => router.push('/admin/discount-codes')}
				onSubmit={handleSubmit}
				loading={loading}
				submitLabel="Create Discount Code"
				submitDisabled={isOffline}
			/>
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1},
	content: {padding: 24, paddingBottom: 32},
	heading: {fontSize: 22, fontWeight: '700', color: '#111', marginVertical: 12},
	formGroup: {gap: 16, marginVertical: 12},
	message: {fontSize: 14, color: '#b45309', marginVertical: 8},
});
