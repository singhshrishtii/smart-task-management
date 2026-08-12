# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Development Workflow

This project follows a feature-based Git workflow:

```text
feature/* → developer → main
```

### Branch Strategy

* `feature/project-setup` — initial project setup
* `feature/backend-foundation` — backend foundation
* `feature/frontend-foundation` — frontend foundation
* `feature/authentication` — user authentication
* `feature/task-management` — task management functionality
* `feature/ai-assistant` — AI-powered task assistant
* `developer` — integration and testing branch
* `main` — stable production branch

### Development Process

1. Create a feature branch from `developer`.
2. Implement and test the feature.
3. Commit changes with a meaningful commit message.
4. Push the feature branch to GitHub.
5. Create a pull request from the feature branch to `developer`.
6. Review and merge the pull request.
7. After integration testing, merge `developer` into `main`.

### Environment Variables

The backend requires the appropriate environment variables for database, authentication, and AI services. Store secrets in `.env` files and never commit actual credentials to GitHub.

### Build Verification

Before merging changes, verify that both the frontend and backend builds complete successfully.
