import {StyleSheet, Text, View} from 'react-native';
import {Redirect, useLocalSearchParams, useRouter} from 'expo-router';
import {Column, NESpinner, NETable} from '@northernexplorer/ui';
import {formatDate} from '@northernexplorer/tools/helpers';
import {AdminArticleListItemType, RolesEnum} from '@northernexplorer/types';
import {Pagination} from '~/core/Pagination';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

const limit = 20;

export function AdminArticles() {
	const router = useRouter();
	const params = useLocalSearchParams<{page?: string}>();
	const page = params.page ? Math.max(1, parseInt(params.page, 10) || 1) : 1;
	const offset = (page - 1) * limit;
	const authentication = useAuthentication();
	const {data, loading} = useApiFetch('system', 'ArticleController', 'getAllAdminPaginated', {limit, offset});

	if (!authentication) return <Redirect href="/user/login" />;
	if (!authentication.roles?.includes(RolesEnum.Admin)) return <Redirect href="404" />;
	if (loading && !data) return <NESpinner />;

	const columns: Column<AdminArticleListItemType>[] = [
		{
			key: 'article',
			title: 'Article',
			flex: 3,
			render: article => (
				<View style={{paddingRight: 12}}>
					<Text style={styles.title} numberOfLines={1}>
						{article.title}
					</Text>
					<Text style={styles.url} numberOfLines={1}>
						/{article.url}
					</Text>
				</View>
			),
		},
		{
			key: 'category',
			title: 'Section',
			flex: 2,
			render: article => <Text style={styles.category}>{article.categoryPath.map(category => category.name).join(' › ')}</Text>,
		},
		{
			key: 'author',
			title: 'Author',
			flex: 2,
			render: article => (
				<Text style={styles.author} numberOfLines={1}>
					{article.author.username || `${article.author.firstName} ${article.author.lastName}`.trim()}
				</Text>
			),
		},
		{
			key: 'updatedAt',
			title: 'Updated',
			flex: 2,
			render: article => <Text style={styles.updated}>{formatDate(article.updatedAt)}</Text>,
		},
	];

	return (
		<View style={styles.container}>
			<NETable
				data={data?.items ?? []}
				columns={columns}
				keyExtractor={article => article.id}
				emptyText="No articles found."
				emptyIcon="newspaper-outline"
				onRowPress={article => router.push(`/admin/articles/${article.id}`)}
			/>
			<Pagination limit={limit} itemCount={data?.items.length ?? 0} totalCount={data?.totalCount} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {flex: 1},
	title: {fontSize: 14, fontWeight: '600', color: '#212529'},
	url: {fontSize: 12, color: '#6c757d', marginTop: 2},
	category: {fontSize: 12, color: '#495057'},
	author: {fontSize: 12, color: '#495057'},
	updated: {fontSize: 12, color: '#6c757d'},
});
