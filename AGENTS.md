## apps/web Rules

- Never call `apiClient` directly; always use `useApiFetch` or `useApiMutation`.
- Do not hardcode error messages in web components or screens when errors come from `useApiFetch` or `useApiMutation`, as those hooks handle error display/reporting themselves.
- Never place logic in /apps/native/src/app. This should only be the layout file.

## Testing Rules

- We only want tests for files in `packages/domain`.
- Tests should always be placed beside the file they test.
- Tests should only be added for controller functions and services.

# Other

- Never create new instances of the entityManager in controllers.
- Do not call this.getEntityManager in repositories when you can just use this.find, or this .findone.

# Junie

- Never use subagents
