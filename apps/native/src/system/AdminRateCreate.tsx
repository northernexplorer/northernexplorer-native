import {useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {NEDropdownField as DropdownField, NEFormActions as FormActions, NEFormField as FormField} from '@northernexplorer/tools-web';
import {RateTypeEnum, RolesEnum} from '@northernexplorer/types';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityContext';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

type Fields = 'type' | 'rate' | 'effectiveDate';
const options = [
	{label: 'Shipping', value: RateTypeEnum.Shipping},
	{label: 'GST', value: RateTypeEnum.GST},
];

export function AdminRateCreate() {
	const router = useRouter();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const [values, setValues] = useState<Record<Fields, string>>({type: '', rate: '', effectiveDate: ''});
	const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
	const {mutate, loading} = useApiMutation('system', 'RateController', 'create');

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;

	const updateField = (field: Fields, value: string) => {
		setValues(previous => ({...previous, [field]: value}));
		setErrors(previous => ({...previous, [field]: undefined}));
	};

	const handleSubmit = async () => {
		if (loading || isOffline) return;
		const nextErrors: Partial<Record<Fields, string>> = {};
		if (!options.some(option => option.value === values.type)) nextErrors.type = 'Select a type.';
		if (!/^\d+(\.\d+)?$/.test(values.rate.trim()) || !Number.isFinite(Number(values.rate))) nextErrors.rate = 'Enter a non-negative rate.';
		const dateText = values.effectiveDate.trim();
		const date = new Date(`${dateText}T00:00:00.000Z`);
		if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateText)
			nextErrors.effectiveDate = 'Enter a valid date in YYYY-MM-DD format.';
		if (Object.keys(nextErrors).length) {
			setErrors(nextErrors);
			return;
		}
		const result = await mutate({type: values.type as RateTypeEnum, rate: Number(values.rate), effectiveDate: date});
		if (result) {
			alertStore.showAlert({message: 'Rate created successfully.', type: 'success'});
			router.replace('/admin/rates');
		}
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.content}>
			<Text style={styles.heading}>Add Rate</Text>
			{isOffline && <Text style={styles.message}>Offline. Reconnect to save changes.</Text>}
			<View style={styles.formGroup}>
				<DropdownField
					fieldName="type"
					label="Type"
					value={values.type}
					options={options}
					updateField={updateField}
					error={errors.type}
					loading={loading}
				/>
				<FormField
					fieldName="rate"
					label="Rate"
					placeholder="e.g. 30 or 0.05"
					value={values.rate}
					updateField={updateField}
					error={errors.rate}
					loading={loading}
					keyboardType="decimal-pad"
				/>
				<FormField
					fieldName="effectiveDate"
					label="Effective date"
					placeholder="YYYY-MM-DD"
					value={values.effectiveDate}
					updateField={updateField}
					error={errors.effectiveDate}
					loading={loading}
				/>
			</View>
			<FormActions
				onCancel={() => router.push('/admin/rates')}
				onSubmit={handleSubmit}
				loading={loading}
				submitLabel="Create Rate"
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
