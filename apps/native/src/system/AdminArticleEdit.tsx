import {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {
	NEDropdownField as DropdownField,
	NEFormActions as FormActions,
	NEFormattedTextAreaField as FormattedTextAreaField,
	NEFormField as FormField,
	NESpinner as Spinner,
} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {Markdown} from '~/layout/Layout';
import {useBrowserTitle} from '~/layout/Layout/components/useBrowserTitle';

export function AdminArticleEdit() {
	const router = useRouter();
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const [title, setTitle] = useState('');
	const [url, setUrl] = useState('');
	const [content, setContent] = useState('');
	const [categoryId, setCategoryId] = useState('');
	const [loadedArticleId, setLoadedArticleId] = useState('');
	const [dirty, setDirty] = useState(false);
	const [errors, setErrors] = useState<{title?: string; url?: string; content?: string; categoryId?: string}>({});
	const {
		data: article,
		loading: fetchingArticle,
		error: fetchError,
		refetch,
	} = useApiFetch('system', 'ArticleController', 'getAdminById', isAdmin && id ? {id} : null);
	useBrowserTitle(article?.id === id ? `Edit ${article.title}` : undefined, 'Edit Article');
	const {
		data: categories,
		loading: fetchingCategories,
		error: categoryError,
		refetch: refetchCategories,
	} = useApiFetch('system', 'ArticleController', 'getAdminCategories', isAdmin ? {} : null);
	const {mutate: editArticle, loading: mutationLoading} = useApiMutation('system', 'ArticleController', 'editAdmin');
	const categoryOptions = (categories ?? []).map(category => ({
		label: category.categoryPath.map(item => item.name).join(' › '),
		value: category.id,
	}));

	useEffect(() => {
		if (!article || article.id !== id || (loadedArticleId === id && dirty)) return;
		setTitle(article.title);
		setUrl(article.url);
		setContent(article.content);
		setCategoryId(article.category.id);
		setErrors({});
		setLoadedArticleId(id);
		setDirty(false);
	}, [article, id, loadedArticleId, dirty]);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loadedArticleId !== id && fetchingArticle) return <Spinner />;
	if (loadedArticleId !== id && fetchError) {
		return (
			<View style={styles.errorContainer}>
				<Text style={styles.errorText}>{fetchError.message}</Text>
				<TouchableOpacity style={styles.retryButton} onPress={refetch}>
					<Text style={styles.retryButtonText}>Retry</Text>
				</TouchableOpacity>
			</View>
		);
	}
	if (loadedArticleId !== id) return <Spinner />;

	const handleSubmit = async () => {
		const nextErrors: {title?: string; url?: string; content?: string; categoryId?: string} = {};
		if (!title.trim()) nextErrors.title = 'Article title is required.';
		if (!url.trim()) nextErrors.url = 'Article URL is required.';
		if (!content.trim()) nextErrors.content = 'Article content is required.';
		if (!categoryOptions.some(category => category.value === categoryId)) nextErrors.categoryId = 'Select an article category.';
		if (Object.keys(nextErrors).length > 0) {
			setErrors(nextErrors);
			return;
		}

		const result = await editArticle({id, title, url, content, categoryId});
		if (result?.success) {
			alertStore.showAlert({message: 'Article updated successfully.', type: 'success'});
			router.push('/admin/articles');
		}
	};

	const updateField = (field: 'title' | 'url' | 'content' | 'categoryId', value: string) => {
		if (field === 'title') setTitle(value);
		if (field === 'url') setUrl(value);
		if (field === 'content') setContent(value);
		if (field === 'categoryId') setCategoryId(value);
		setDirty(true);
		setErrors(previous => ({...previous, [field]: undefined}));
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
			<View style={styles.content}>
				<Text style={styles.category}>{article?.categoryPath.map(category => category.name).join(' › ')}</Text>
				<Text style={styles.heading}>Edit Article</Text>
				<Text style={styles.author}>By {article?.author.username || `${article?.author.firstName} ${article?.author.lastName}`.trim()}</Text>
				<View style={styles.formGroup}>
					<DropdownField
						fieldName="categoryId"
						label="Category"
						value={categoryId}
						options={categoryOptions}
						updateField={updateField}
						error={errors.categoryId}
						loading={mutationLoading || fetchingCategories}
						disabled={!categoryOptions.length}
						isSearchable
					/>
					{!categories && categoryError && (
						<TouchableOpacity onPress={refetchCategories}>
							<Text style={styles.errorText}>{categoryError.message} — Retry</Text>
						</TouchableOpacity>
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
	category: {color: '#0088cc', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1},
	heading: {fontSize: 22, fontWeight: '700', color: '#111', marginVertical: 12},
	author: {fontSize: 14, color: '#666', marginBottom: 12, lineHeight: 20},
	formGroup: {gap: 16, marginVertical: 12},
	errorText: {fontSize: 12, color: '#dc3545', marginTop: 4},
	errorContainer: {padding: 24, alignItems: 'center', gap: 12},
	retryButton: {backgroundColor: '#0088cc', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 18},
	retryButtonText: {color: '#ffffff', fontWeight: '600'},
});
