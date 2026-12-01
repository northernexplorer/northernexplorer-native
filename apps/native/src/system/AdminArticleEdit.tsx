import React, {useEffect, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {Spinner} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

export function AdminArticleEdit() {
	const router = useRouter();
	const {id} = useLocalSearchParams<{id: string}>();
	const authentication = useAuthentication();
	const [title, setTitle] = useState('');
	const [url, setUrl] = useState('');
	const [content, setContent] = useState('');
	const [loadedArticleId, setLoadedArticleId] = useState('');
	const [errors, setErrors] = useState<{title?: string; url?: string; content?: string}>({});
	const {
		data: article,
		loading: fetchingArticle,
		error: fetchError,
		refetch,
	} = useApiFetch('system', 'ArticleController', 'getAdminById', id ? {id} : null);
	const {mutate: editArticle, loading: mutationLoading} = useApiMutation('system', 'ArticleController', 'editAdmin');

	useEffect(() => {
		if (!article || article.id !== id || loadedArticleId === id) return;
		setTitle(article.title);
		setUrl(article.url);
		setContent(article.content);
		setErrors({});
		setLoadedArticleId(id);
	}, [article, id, loadedArticleId]);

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

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
			<View style={styles.card}>
				<Text style={styles.category}>{article?.categoryPath.map(category => category.name).join(' › ')}</Text>
				<Text style={styles.author}>By {article?.author.username || `${article?.author.firstName} ${article?.author.lastName}`.trim()}</Text>
				<Text style={styles.label}>Title</Text>
				<TextInput
					value={title}
					onChangeText={value => {
						setTitle(value);
						if (errors.title) setErrors(previous => ({...previous, title: undefined}));
					}}
					editable={!mutationLoading}
					style={[styles.input, errors.title && styles.inputError]}
				/>
				{errors.title && <Text style={styles.errorText}>{errors.title}</Text>}

				<Text style={styles.label}>URL</Text>
				<TextInput
					value={url}
					onChangeText={value => {
						setUrl(value);
						if (errors.url) setErrors(previous => ({...previous, url: undefined}));
					}}
					editable={!mutationLoading}
					autoCapitalize="none"
					style={[styles.input, errors.url && styles.inputError]}
				/>
				{errors.url && <Text style={styles.errorText}>{errors.url}</Text>}

				<Text style={styles.label}>Markdown Content</Text>
				<TextInput
					value={content}
					onChangeText={value => {
						setContent(value);
						if (errors.content) setErrors(previous => ({...previous, content: undefined}));
					}}
					editable={!mutationLoading}
					multiline
					textAlignVertical="top"
					style={[styles.contentInput, errors.content && styles.inputError]}
				/>
				{errors.content && <Text style={styles.errorText}>{errors.content}</Text>}

				<View style={styles.buttonRow}>
					<TouchableOpacity
						style={[styles.button, styles.cancelButton]}
						onPress={() => router.push('/admin/articles')}
						disabled={mutationLoading}
					>
						<Text style={styles.cancelButtonText}>Cancel</Text>
					</TouchableOpacity>
					<TouchableOpacity
						style={[styles.button, styles.saveButton, mutationLoading && styles.buttonDisabled]}
						onPress={handleSubmit}
						disabled={mutationLoading}
					>
						{mutationLoading ? (
							<ActivityIndicator size="small" color="#ffffff" />
						) : (
							<Text style={styles.saveButtonText}>Save Changes</Text>
						)}
					</TouchableOpacity>
				</View>
			</View>
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1},
	contentContainer: {padding: 16, maxWidth: 800, width: '100%', alignSelf: 'center'},
	card: {backgroundColor: '#ffffff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#e9ecef'},
	category: {fontSize: 13, fontWeight: '600', color: '#495057', marginBottom: 4},
	author: {fontSize: 12, color: '#6c757d', marginBottom: 20},
	label: {fontSize: 14, fontWeight: '600', color: '#212529', marginTop: 16, marginBottom: 6},
	input: {borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 12, fontSize: 14, color: '#212529'},
	contentInput: {
		borderWidth: 1,
		borderColor: '#ced4da',
		borderRadius: 8,
		padding: 12,
		fontSize: 14,
		color: '#212529',
		minHeight: 360,
	},
	inputError: {borderColor: '#dc3545'},
	errorText: {fontSize: 12, color: '#dc3545', marginTop: 4},
	errorContainer: {padding: 24, alignItems: 'center', gap: 12},
	retryButton: {backgroundColor: '#0088cc', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 18},
	retryButtonText: {color: '#ffffff', fontWeight: '600'},
	buttonRow: {flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 24},
	button: {minWidth: 120, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
	cancelButton: {backgroundColor: '#f1f3f5'},
	cancelButtonText: {color: '#495057', fontWeight: '600', fontSize: 14},
	saveButton: {backgroundColor: '#0088cc'},
	saveButtonText: {color: '#ffffff', fontWeight: '600', fontSize: 14},
	buttonDisabled: {opacity: 0.6},
});
