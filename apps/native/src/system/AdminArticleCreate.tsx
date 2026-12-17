import {useMemo, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {AdminArticleCategoryType, RolesEnum} from '@northernexplorer/types';
import {
	NEDropdownField as DropdownField,
	NEFormActions as FormActions,
	NEFormField as FormField,
	NEFormattedTextAreaField as FormattedTextAreaField,
	NESpinner as Spinner,
} from '@northernexplorer/tools-web';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {Markdown} from '~/layout/Layout';

type FormFields = 'title' | 'url' | 'content' | 'categoryId';
type FormErrors = Partial<Record<FormFields, string>>;

export function AdminArticleCreate() {
	const router = useRouter();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const [title, setTitle] = useState('');
	const [url, setUrl] = useState('');
	const [content, setContent] = useState('');
	const [categoryId, setCategoryId] = useState('');
	const [errors, setErrors] = useState<FormErrors>({});
	const {
		data: categories,
		loading: fetchingCategories,
		error: categoryError,
		refetch,
	} = useApiFetch('system', 'ArticleController', 'getAdminCategories', isAdmin ? {} : null);
	const {mutate: createArticle, loading: mutationLoading} = useApiMutation('system', 'ArticleController', 'createAdmin');
	const categoryOptions = useMemo(
		() =>
			(categories ?? []).map((category: AdminArticleCategoryType) => ({
				label: category.categoryPath.map(item => item.name).join(' › '),
				value: category.id,
			})),
		[categories],
	);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (fetchingCategories && !categories) return <Spinner />;
	if (!categories && categoryError) {
		return (
			<View style={styles.errorContainer}>
				<Text style={styles.errorText}>{categoryError.message}</Text>
				<TouchableOpacity style={styles.retryButton} onPress={refetch}>
					<Text style={styles.retryButtonText}>Retry</Text>
				</TouchableOpacity>
			</View>
		);
	}

	const updateField = (field: FormFields, value: string) => {
		if (field === 'title') setTitle(value);
		if (field === 'url') setUrl(value);
		if (field === 'content') setContent(value);
		if (field === 'categoryId') setCategoryId(value);
		setErrors(previous => ({...previous, [field]: undefined}));
	};

	const handleSubmit = async () => {
		const nextErrors: FormErrors = {};
		if (!title.trim()) nextErrors.title = 'Article title is required.';
		if (!url.trim()) nextErrors.url = 'Article URL is required.';
		if (!content.trim()) nextErrors.content = 'Article content is required.';
		if (!categoryOptions.length) nextErrors.categoryId = 'No public article categories are available.';
		else if (!categoryOptions.some(category => category.value === categoryId)) nextErrors.categoryId = 'Select an article category.';
		if (Object.keys(nextErrors).length > 0) {
			setErrors(nextErrors);
			return;
		}

		const result = await createArticle({title, url, content, categoryId});
		if (result?.success) {
			alertStore.showAlert({message: 'Article created successfully.', type: 'success'});
			router.replace('/admin/articles');
		}
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
			<View style={styles.content}>
				<Text style={styles.heading}>Add Article</Text>
				<View style={styles.formGroup}>
					<DropdownField
						fieldName="categoryId"
						label="Category"
						value={categoryId}
						options={categoryOptions}
						updateField={updateField}
						error={errors.categoryId}
						loading={mutationLoading}
						disabled={!categoryOptions.length}
						isSearchable
					/>
					{categories && categoryOptions.length === 0 && (
						<Text style={styles.emptyCategories}>No public article categories are available.</Text>
					)}
					<FormField
						fieldName="title"
						label="Title"
						placeholder="Enter article title"
						value={title}
						updateField={updateField}
						error={errors.title}
						loading={mutationLoading}
					/>
					<FormField
						fieldName="url"
						label="URL"
						placeholder="Enter article URL"
						value={url}
						updateField={updateField}
						error={errors.url}
						loading={mutationLoading}
						autoCapitalize="none"
					/>
					<FormattedTextAreaField
						fieldName="content"
						label="Content"
						placeholder="Enter article content..."
						value={content}
						updateField={updateField}
						error={errors.content}
						loading={mutationLoading}
						numberOfLines={8}
						renderPreview={value => <Markdown content={value} />}
					/>
				</View>
				<FormActions
					onCancel={() => router.push('/admin/articles')}
					onSubmit={handleSubmit}
					loading={mutationLoading}
					submitLabel="Create Article"
					submitDisabled={!categoryOptions.length}
				/>
			</View>
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1},
	contentContainer: {paddingBottom: 32},
	content: {padding: 24},
	heading: {fontSize: 22, fontWeight: '700', color: '#111', marginVertical: 12},
	formGroup: {gap: 16, marginVertical: 12},
	emptyCategories: {fontSize: 12, color: '#dc3545', marginTop: -12},
	errorContainer: {padding: 24, alignItems: 'center', gap: 12},
	errorText: {fontSize: 12, color: '#dc3545', marginTop: 4},
	retryButton: {backgroundColor: '#0088cc', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 18},
	retryButtonText: {color: '#ffffff', fontWeight: '600'},
});
