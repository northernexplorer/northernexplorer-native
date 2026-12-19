import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettierPlugin from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';
import reactPlugin from 'eslint-plugin-react';
import {meta, parseForESLint} from 'jsonc-eslint-parser';
import path from 'path';
import reactImport from 'eslint-plugin-import';

export default [
	{
		ignores: [
			'**/dist/**',
			'**/.expo/**',
			'**/node_modules/**',
			'.yarn/releases/**',
			'web-build/**',
			'android/**',
			'**/android/**',
			'ios/**',
			'**/ios/**',
		],
	},
	{
		plugins: {
			react: reactPlugin,
			local: {
				rules: {
					'no-renamed-imports': {
						create(context) {
							return {
								ImportSpecifier(node) {
									if ((node.imported.name ?? node.imported.value) !== node.local.name) {
										context.report({node, message: "Do not rename named imports using 'as'."});
									}
								},
							};
						},
					},
				},
			},
		},
		settings: {
			react: {version: 'detect'},
		},
		rules: {
			'local/no-renamed-imports': 'error',
			'no-restricted-syntax': [
				'error',
				{
					selector:
						'CallExpression[callee.type="MemberExpression"][callee.object.type="ThisExpression"][callee.property.name="persist"] > NewExpression',
					message: 'Do not instantiate a new object directly inside this.persist(...).',
				},
				{
					selector: 'ImportNamespaceSpecifier',
					message: "Do not use namespace imports ('import * as ...').",
				},
			],
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: 'react',
							importNames: ['default'],
							message: 'Do not import default React. Import named hooks, types, or APIs from "react" instead.',
						},
					],
				},
			],
			'react/no-multi-comp': ['error', {ignoreStateless: false}],
		},
	},
	// Target pure JS/MJS scripts for Prettier
	{
		files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
		plugins: {
			prettier: prettierPlugin,
		},
		rules: {
			'prettier/prettier': 'error',
		},
	},
	// Dedicated block assigning the proper structural parser to JSON files
	{
		files: ['**/*.json'],
		languageOptions: {
			parser: {meta, parseForESLint},
		},
		plugins: {
			prettier: prettierPlugin,
		},
		rules: {
			'prettier/prettier': 'error',
		},
	},
	{
		files: ['**/*.{ts,tsx}', 'apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
		languageOptions: {
			parser: tsParser,
			parserOptions: {
				project: [path.join(import.meta.dirname, 'apps/*/tsconfig.json'), path.join(import.meta.dirname, 'packages/*/tsconfig.json')],
				tsconfigRootDir: import.meta.dirname,
			},
		},
		plugins: {
			'@typescript-eslint': tsPlugin,
			prettier: prettierPlugin,
			react: reactPlugin,
			import: reactImport,
		},
		rules: {
			...tsPlugin.configs.recommended.rules,
			'prettier/prettier': 'error',

			// Prevent unnecessary curly braces in JSX props and children
			'react/jsx-curly-brace-presence': ['error', {props: 'never', children: 'never'}],

			// Added Type-Aware Rules
			'@typescript-eslint/no-unnecessary-condition': 'error',
			'@typescript-eslint/await-thenable': 'error',
			'@typescript-eslint/require-await': 'error',
			'import/no-duplicates': ['error', {'prefer-inline': true}],
			'import/order': [
				'error',
				{
					'newlines-between': 'never',
				},
			],
		},
	},
	prettierConfig,
];
