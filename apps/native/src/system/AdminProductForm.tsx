import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {DropdownField, FormActions, FormField, Spinner, TextAreaField} from '@northernexplorer/tools-web';
import {RolesEnum, StatusEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityContext';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';

type Fields = 'name' | 'description' | 'price' | 'currencyCode' | 'imageUrl' | 'status' | 'inventoryCount';
type Values = Record<Fields, string>;
const emptyValues: Values = {
	name: '',
	description: '',
	price: '',
	currencyCode: '',
	imageUrl: '',
	status: StatusEnum.ComingSoon,
	inventoryCount: '0',
};
const statusOptions = Object.values(StatusEnum).map(value => ({label: value, value}));

export function AdminProductCreate() {
	return <AdminProductForm editing={false} />;
}

export function AdminProductEdit() {
	return <AdminProductForm editing />;
}

function AdminProductForm({editing}: {editing: boolean}) {
	const router = useRouter();
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const [values, setValues] = useState<Values>(emptyValues);
	const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
	const [loadedId, setLoadedId] = useState('');
	const [dirty, setDirty] = useState(false);
	const {data, loading, refetch} = useApiFetch('store', 'ProductController', 'getAll', editing && isAdmin ? {} : null);
	const {mutate: createProduct, loading: creating} = useApiMutation('store', 'ProductController', 'create');
	const {mutate: editProduct, loading: updating} = useApiMutation('store', 'ProductController', 'edit');
	const product = editing ? data?.find(item => item.id === id) : undefined;
	const saving = creating || updating;
	useBrowserTitle(product ? `Edit ${product.name}` : undefined, editing ? 'Edit Product' : 'Add Product');

	useEffect(() => {
		if (!product || (loadedId === id && dirty)) return;
		setValues({
			name: product.name,
			description: product.description,
			price: product.price,
			currencyCode: product.currencyCode,
			imageUrl: product.imageUrl ?? '',
			status: product.status,
			inventoryCount: String(product.inventoryCount),
		});
		setErrors({});
		setLoadedId(product.id);
		setDirty(false);
	}, [product, id, loadedId, dirty]);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (editing && loading && !data && !isOffline) return <Spinner />;

	const updateField = (field: Fields, value: string) => {
		setValues(previous => ({...previous, [field]: value}));
		setErrors(previous => ({...previous, [field]: undefined}));
		setDirty(true);
	};

	const handleSubmit = async () => {
		if (saving || isOffline || (editing && (!product || loadedId !== id))) return;
		const nextErrors: Partial<Record<Fields, string>> = {};
		if (!values.name.trim()) nextErrors.name = 'Name is required.';
		if (!values.description.trim()) nextErrors.description = 'Description is required.';
		if (!/^\d+(\.\d+)?$/.test(values.price.trim())) nextErrors.price = 'Enter a non-negative price.';
		if (!/^[A-Z]{3}$/.test(values.currencyCode.trim())) nextErrors.currencyCode = 'Enter a three-letter uppercase currency code.';
		if (!/^\d+$/.test(values.inventoryCount.trim()) || Number(values.inventoryCount) > 2147483647)
			nextErrors.inventoryCount = 'Enter a whole number between 0 and 2147483647.';
		if (!statusOptions.some(option => option.value === values.status)) nextErrors.status = 'Select a status.';
		if (Object.keys(nextErrors).length) {
			setErrors(nextErrors);
			return;
		}
		const input = {
			name: values.name.trim(),
			description: values.description.trim(),
			price: values.price.trim(),
			currencyCode: values.currencyCode.trim(),
			imageUrl: values.imageUrl.trim() || null,
			status: values.status as StatusEnum,
			inventoryCount: Number(values.inventoryCount),
		};
		const result = editing ? await editProduct({id, ...input}) : await createProduct(input);
		if (result) {
			alertStore.showAlert({message: editing ? 'Product updated successfully.' : 'Product created successfully.', type: 'success'});
			router.replace('/admin/products');
		}
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.content}>
			<Text style={styles.heading}>{editing ? 'Edit Product' : 'Add Product'}</Text>
			{isOffline && <Text style={styles.message}>Offline. Reconnect to save changes.</Text>}
			{editing && !data && (
				<TouchableOpacity onPress={refetch}>
					<Text style={styles.message}>Products unavailable. Retry</Text>
				</TouchableOpacity>
			)}
			{editing && data && !product && <Text style={styles.message}>Product not found.</Text>}
			{(!editing || (product && loadedId === id)) && (
				<View style={styles.formGroup}>
					<FormField
						fieldName="name"
						label="Name"
						placeholder="Enter product name"
						value={values.name}
						updateField={updateField}
						error={errors.name}
						loading={saving}
					/>
					<TextAreaField
						fieldName="description"
						label="Description"
						placeholder="Enter product description"
						value={values.description}
						updateField={updateField}
						error={errors.description}
						loading={saving}
					/>
					<FormField
						fieldName="price"
						label="Price"
						placeholder="0.00"
						value={values.price}
						updateField={updateField}
						error={errors.price}
						loading={saving}
					/>
					<FormField
						fieldName="currencyCode"
						label="Currency Code"
						placeholder="USD"
						value={values.currencyCode}
						updateField={updateField}
						error={errors.currencyCode}
						loading={saving}
					/>
					<FormField
						fieldName="imageUrl"
						label="Image URL (optional)"
						placeholder="https://"
						value={values.imageUrl}
						updateField={updateField}
						error={errors.imageUrl}
						loading={saving}
						autoCapitalize="none"
					/>
					<DropdownField
						fieldName="status"
						label="Status"
						value={values.status}
						options={statusOptions}
						updateField={updateField}
						error={errors.status}
						loading={saving}
					/>
					<FormField
						fieldName="inventoryCount"
						label="Inventory Count"
						placeholder="0"
						value={values.inventoryCount}
						updateField={updateField}
						error={errors.inventoryCount}
						loading={saving}
					/>
				</View>
			)}
			<FormActions
				onCancel={() => router.push('/admin/products')}
				onSubmit={handleSubmit}
				loading={saving}
				submitLabel={editing ? 'Save Product' : 'Create Product'}
				submitDisabled={isOffline || (editing && (!product || loadedId !== id))}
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
