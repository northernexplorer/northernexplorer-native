import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {AvatarDetails, AvatarHeaderType} from '@northernexplorer/types';

type AvatarCacheEntry = {
	details?: AvatarDetails;
	avatar: AvatarHeaderType | null;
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
		cacheAvatarDetails(state, action: PayloadAction<{username: string; details: AvatarDetails; expectedRevision: number}>) {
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
		updateCachedAvatar(state, action: PayloadAction<{username: string; avatar?: AvatarHeaderType}>) {
			const {username, avatar} = action.payload;
			const key = normalizeUsername(username);
			if (!key) return;

			const current = state.byUsername[key];
			state.byUsername[key] = {
				details: current?.details ? {...current.details, avatar} : undefined,
				avatar: avatar ?? null,
				revision: (current?.revision ?? 0) + 1,
			};
		},
	},
});

export const {cacheAvatarDetails, updateCachedAvatar} = avatarSlice.actions;

export default avatarSlice.reducer;
