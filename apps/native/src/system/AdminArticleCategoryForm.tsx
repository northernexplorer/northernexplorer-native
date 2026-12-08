import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {DropdownField, FormActions, FormField, Spinner} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {useIsOffline} from '~/core/ConnectivityProvider';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';

type FormFields = 'name' | 'parentId';

export function AdminArticleCategoryCreate() {
	return <AdminArticleCategoryForm editing={false} />;
}

export function AdminArticleCategoryEdit() {
	return <AdminArticleCategoryForm editing />;
}

function AdminArticleCategoryForm({editing}: {editing: boolean}) {
	const router = useRouter();
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {isOffline} = useIsOffline();
	const [name, setName] = useState('');
	const [parentId, setParentId] = useState('');
	const [loadedId, setLoadedId] = useState('');
	const [dirty, setDirty] = useState(false);
	const [submitFailed, setSubmitFailed] = useState(false);
	const [errors, setErrors] = useState<Partial<Record<FormFields, string>>>({});
	const {data: categories, loading, error, refetch} = useApiFetch('system', 'ArticleController', 'getAdminCategories', isAdmin ? {} : null);
	const {mutate: createCategory, loading: creating, error: createError} = useApiMutation('system', 'ArticleController', 'createAdminCategory');
	const {mutate: editCategory, loading: updating, error: editError} = useApiMutation('system', 'ArticleController', 'editAdminCategory');
	const category = editing ? categories?.find(item => item.id === id) : undefined;
	useBrowserTitle(category ? `Edit ${category.name}` : undefined, editing ? 'Edit Category' : 'Add Category');
	const editable = Boolean(category && category.categoryPath.length > 1);
	const mutationLoading = creating || updating;
	const categoryOptions = (categories ?? [])
		.filter(item => !editing || (editable && item.section === category?.section && !item.categoryPath.some(path => path.id === id)))
		.map(item => ({label: item.categoryPath.map(path => path.name).join(' › '), value: item.id}));

	useEffect(() => {
		if (!editing || !category || category.categoryPath.length <= 1 || (loadedId === id && dirty)) return;
		setName(category.name);
		setParentId(category.categoryPath[category.categoryPath.length - 2].id);
		setErrors({});
		setLoadedId(category.id);
		setDirty(false);
	}, [editing, category, id, loadedId, dirty]);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (!categories && loading && !isOffline) return <Spinner />;

	const updateField = (field: FormFields, value: string) => {
		if (field === 'name') setName(value);
		if (field === 'parentId') setParentId(value);
		setDirty(true);
		setSubmitFailed(false);
		setErrors(previous => ({...previous, [field]: undefined}));
	};

	const canSubmit = Boolean(categories && !error && !isOffline && categoryOptions.length && (!editing || (editable && loadedId === id)));
	const handleSubmit = async () => {
		if (!canSubmit || mutationLoading) return;
		setSubmitFailed(false);
		const nextErrors: Partial<Record<FormFields, string>> = {};
		if (!name.trim()) nextErrors.name = 'Category name is required.';
		if (!categoryOptions.some(option => option.value === parentId)) nextErrors.parentId = 'Select a parent category.';
		if (Object.keys(nextErrors).length) {
			setErrors(nextErrors);
			return;
		}

		const result = editing ? await editCategory({id, name: name.trim(), parentId}) : await createCategory({name: name.trim(), parentId});
		if (result?.success) {
			alertStore.showAlert({message: editing ? 'Category updated successfully.' : 'Category created successfully.', type: 'success'});
			router.replace('/admin/article-categories');
		} else if (result) {
			setSubmitFailed(true);
		}
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.content}>
			<Text style={styles.heading}>{editing ? 'Edit Category' : 'Add Category'}</Text>
			{isOffline && <Text style={styles.message}>Offline. Reconnect to save changes.</Text>}
			{error && (
				<TouchableOpacity onPress={refetch}>
					<Text style={styles.message}>{error.message} — Retry</Text>
				</TouchableOpacity>
			)}
			{!categories && !error && <Text style={styles.message}>Categories are unavailable. Connect to the server and try again.</Text>}
			{(editing ? editError : createError) && <Text style={styles.message}>{(editing ? editError : createError)?.message}</Text>}
			{submitFailed && <Text style={styles.message}>The category was not saved. Please try again.</Text>}
			{categories && editing && !editable && (
				<Text style={styles.message}>This category is missing or is a protected root and cannot be edited.</Text>
			)}
			{categories && !categoryOptions.length && (!editing || editable) && (
				<Text style={styles.message}>No parent categories are available.</Text>
			)}
			{(!editing || (editable && loadedId === id)) && (
				<View style={styles.formGroup}>
					<FormField
						fieldName="name"
						label="Name"
						placeholder="Enter category name"
						value={name}
						updateField={updateField}
						error={errors.name}
						loading={mutationLoading}
					/>
					<DropdownField
						fieldName="parentId"
						label="Parent Category"
						value={parentId}
						options={categoryOptions}
						updateField={updateField}
						error={errors.parentId}
						loading={mutationLoading}
						disabled={!categoryOptions.length}
						isSearchable
					/>
				</View>
			)}
			<FormActions
				onCancel={() => router.push('/admin/article-categories')}
				onSubmit={handleSubmit}
				loading={mutationLoading}
				submitLabel={editing ? 'Save Category' : 'Create Category'}
				submitDisabled={!canSubmit}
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
