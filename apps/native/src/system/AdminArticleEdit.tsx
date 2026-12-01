import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {FormActions, FormField, FormattedTextAreaField, Spinner} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {Markdown} from '~/layout/Layout';

export function AdminArticleEdit() {
	const router = useRouter();
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const [title, setTitle] = useState('');
	const [url, setUrl] = useState('');
	const [content, setContent] = useState('');
	const [loadedArticleId, setLoadedArticleId] = useState('');
	const [dirty, setDirty] = useState(false);
	const [errors, setErrors] = useState<{title?: string; url?: string; content?: string}>({});
	const {
		data: article,
		loading: fetchingArticle,
		error: fetchError,
		refetch,
	} = useApiFetch('system', 'ArticleController', 'getAdminById', id ? {id} : null);
	const {mutate: editArticle, loading: mutationLoading} = useApiMutation('system', 'ArticleController', 'editAdmin');

	useEffect(() => {
		if (!article || article.id !== id || (loadedArticleId === id && dirty)) return;
		setTitle(article.title);
		setUrl(article.url);
		setContent(article.content);
		setErrors({});
		setLoadedArticleId(id);
		setDirty(false);
	}, [article, id, loadedArticleId, dirty]);

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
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
		const nextErrors: {title?: string; url?: string; content?: string} = {};
		if (!title.trim()) nextErrors.title = 'Article title is required.';
		if (!url.trim()) nextErrors.url = 'Article URL is required.';
		if (!content.trim()) nextErrors.content = 'Article content is required.';
		if (Object.keys(nextErrors).length > 0) {
			setErrors(nextErrors);
			return;
		}

		const result = await editArticle({id, title, url, content});
		if (result?.success) {
			alertStore.showAlert({message: 'Article updated successfully.', type: 'success'});
			router.push('/admin/articles');
		}
	};

	const updateField = (field: 'title' | 'url' | 'content', value: string) => {
		if (field === 'title') setTitle(value);
		if (field === 'url') setUrl(value);
		if (field === 'content') setContent(value);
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
				<FormActions onCancel={() => router.push('/admin/articles')} onSubmit={handleSubmit} loading={mutationLoading} />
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
