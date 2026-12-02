import type {ComponentType} from 'react';

export type FormState = {
	component: ComponentType | null;
};

let listeners: Array<(state: FormState) => void> = [];
let state: FormState = {component: null};

export const formStore = {
	showForm: (component: ComponentType) => {
		state = {component};
		listeners.forEach(listener => listener(state));
	},
	clearForm: () => {
		state = {component: null};
		listeners.forEach(listener => listener(state));
	},
	isActive: (component: ComponentType) => state.component === component,
	subscribe: (listener: (state: FormState) => void) => {
		listeners.push(listener);
		return () => {
			listeners = listeners.filter(existingListener => existingListener !== listener);
		};
	},
};
