import React, {useMemo, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Redirect, useRouter} from 'expo-router';
import {DropdownField, FormField, Spinner} from '@northernexplorer/tools-web';
import {RolesEnum} from '@northernexplorer/types';
import {useApiFetch} from '~/core/useApiFetch';
import {useApiMutation} from '~/core/useApiMutation';
import {alertStore} from '~/core/alertStore';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';

type Settings = {
	topCode: string;
	bottomCode: string;
	categoryIds: string[];
	androidTopAdUnitId: string;
	androidBottomAdUnitId: string;
	iosTopAdUnitId: string;
	iosBottomAdUnitId: string;
};

type Category = {id: string; name: string; parentId: string | null};

export function ArticleAdSettings() {
	const authentication = useAuthentication();
	const isAdmin = Boolean(authentication?.roles?.includes(RolesEnum.Admin));
	const {data, loading} = useApiFetch('system', 'ArticleAdsController', 'getSettings', {}, {skip: !isAdmin});

	if (!authentication) return <Redirect href="/user/login" />;
	if (!isAdmin) return <Redirect href="404" />;
	if (loading || !data) return <Spinner />;

	return <SettingsForm key={JSON.stringify(data.settings)} initialSettings={data.settings} categories={data.categories} />;
}

function SettingsForm({initialSettings, categories}: {initialSettings: Settings; categories: Category[]}) {
	const router = useRouter();
	const [settings, setSettings] = useState(initialSettings);
	const {mutate, loading} = useApiMutation('system', 'ArticleAdsController', 'updateSettings');
	const options = useMemo(() => {
		const byId = new Map(categories.map(category => [category.id, category]));
		return categories.map(category => {
			const names = [category.name];
			const visited = new Set([category.id]);
			let parent = category.parentId ? byId.get(category.parentId) : undefined;
			while (parent && !visited.has(parent.id)) {
				visited.add(parent.id);
				names.unshift(parent.name);
				parent = parent.parentId ? byId.get(parent.parentId) : undefined;
			}
			return {label: names.join(' › '), value: category.id};
		});
	}, [categories]);

	const updateText = (name: Exclude<keyof Settings, 'categoryIds'>, value: string) => setSettings(previous => ({...previous, [name]: value}));
	const save = async () => {
		const result = await mutate(settings);
		if (result?.success) {
			alertStore.showAlert({message: 'Article advertising settings saved.', type: 'success'});
			router.push('/admin');
		}
	};

	return (
		<View style={styles.container}>
			<Text style={styles.description}>
				Choose categories where ads may appear. Selecting a category includes its subcategories. Users above Core never see ads.
			</Text>
			<View style={styles.card}>
				<DropdownField<'categoryIds', string>
					fieldName="categoryIds"
					label="Article categories"
					value={settings.categoryIds}
					options={options}
					updateField={(_, value) => setSettings(previous => ({...previous, categoryIds: value}))}
					isMultiSelect
					isSearchable
				/>
				<Text style={styles.description}>Paste trusted Google ad code for the website. Leave a placement empty to disable it.</Text>
				<FormField
					fieldName="topCode"
					label="Web: top ad code"
					value={settings.topCode}
					updateField={updateText}
					placeholder="Google ad code"
					multiline
					loading={loading}
				/>
				<FormField
					fieldName="bottomCode"
					label="Web: bottom ad code"
					value={settings.bottomCode}
					updateField={updateText}
					placeholder="Google ad code"
					multiline
					loading={loading}
				/>
				<Text style={styles.description}>
					Native ads require Google Mobile Ads app IDs configured in the app build, as well as the ad unit IDs below.
				</Text>
				<FormField
					fieldName="androidTopAdUnitId"
					label="Android: top ad unit ID"
					value={settings.androidTopAdUnitId}
					updateField={updateText}
					placeholder="ca-app-pub-.../..."
					loading={loading}
				/>
				<FormField
					fieldName="androidBottomAdUnitId"
					label="Android: bottom ad unit ID"
					value={settings.androidBottomAdUnitId}
					updateField={updateText}
					placeholder="ca-app-pub-.../..."
					loading={loading}
				/>
				<FormField
					fieldName="iosTopAdUnitId"
					label="iOS: top ad unit ID"
					value={settings.iosTopAdUnitId}
					updateField={updateText}
					placeholder="ca-app-pub-.../..."
					loading={loading}
				/>
				<FormField
					fieldName="iosBottomAdUnitId"
					label="iOS: bottom ad unit ID"
					value={settings.iosBottomAdUnitId}
					updateField={updateText}
					placeholder="ca-app-pub-.../..."
					loading={loading}
				/>
				<View style={styles.buttonRow}>
					<TouchableOpacity style={styles.cancel} onPress={() => router.push('/admin')} disabled={loading}>
						<Text>Cancel</Text>
					</TouchableOpacity>
					<TouchableOpacity style={styles.save} onPress={save} disabled={loading}>
						{loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Save settings</Text>}
					</TouchableOpacity>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {width: '100%', maxWidth: 700, alignSelf: 'center', padding: 16},
	description: {color: '#6c757d', fontSize: 14, lineHeight: 20},
	card: {backgroundColor: '#fff', borderRadius: 16, padding: 20, marginTop: 16, gap: 16, borderWidth: 1, borderColor: '#e9ecef'},
	buttonRow: {flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8},
	cancel: {paddingVertical: 12, paddingHorizontal: 20, backgroundColor: '#f1f3f5', borderRadius: 8},
	save: {paddingVertical: 12, paddingHorizontal: 20, backgroundColor: '#0088cc', borderRadius: 8},
	saveText: {color: '#fff', fontWeight: '600'},
});
