import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {AvatarDetails, AvatarHeaderType} from '@northernexplorer/types';
import {serialize, Serialized} from '~/core/serialize';

type AvatarCacheEntry = {
	details?: Serialized<AvatarDetails>;
	avatar: Serialized<AvatarHeaderType> | null;
	revision: number;
};

type AvatarState = {
	byUsername: Record<string, AvatarCacheEntry | undefined>;
};

const initialState: AvatarState = {
	byUsername: {},
};

export function normalizeUsername(username: string): string {
	return username.trim().toLowerCase();
}

const avatarSlice = createSlice({
	name: 'avatar',
	initialState,
	reducers: {
		cacheAvatarDetails: {
			reducer(state, action: PayloadAction<Serialized<{username: string; details: AvatarDetails; expectedRevision: number}>>) {
				const {username, details, expectedRevision} = action.payload;
				const key = normalizeUsername(username);
				if (!key) return;

				const current = state.byUsername[key];
				if ((current?.revision ?? 0) !== expectedRevision) return;

				state.byUsername[key] = {
					details,
					avatar: details.avatar ?? null,
					revision: expectedRevision + 1,
				};
			},
			prepare(payload: {username: string; details: AvatarDetails; expectedRevision: number}) {
				return {payload: serialize(payload)};
			},
		},
		updateCachedAvatar: {
			reducer(state, action: PayloadAction<Serialized<{username: string; avatar?: AvatarHeaderType}>>) {
				const {username, avatar} = action.payload;
				const key = normalizeUsername(username);
				if (!key) return;

				const current = state.byUsername[key];
				let details = current?.details ? {...current.details} : undefined;
				if (details) {
					if (avatar) details.avatar = avatar;
					else delete details.avatar;
				}

				state.byUsername[key] = {
					...(details ? {details} : {}),
					avatar: avatar ?? null,
					revision: (current?.revision ?? 0) + 1,
				};
			},
			prepare(payload: {username: string; avatar?: AvatarHeaderType}) {
				return {payload: serialize(payload)};
			},
		},
	},
});

export const {cacheAvatarDetails, updateCachedAvatar} = avatarSlice.actions;

export default avatarSlice.reducer;
