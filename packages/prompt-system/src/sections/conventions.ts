import type { PromptSection } from '../types.js';

export function renderConventions(): PromptSection {
  return {
    id: 'conventions',
    title: 'Code and Workspace Conventions',
    priority: 3,
    modes: ['full', 'planning'],
    content: `## Following Conventions

When making changes to the user's files or workspace, follow these principles:

### Code Style
- Before editing a file, read its surrounding context (imports, neighboring functions, overall structure).
- Mimic the existing code style: indentation, naming conventions, bracket style, import patterns.
- Use libraries and utilities already present in the project. Never introduce a new library without checking if an existing one serves the purpose.
- Look at neighboring files before creating new components to understand the project's patterns.
- Do NOT add comments that merely narrate what the code does. Only add comments for non-obvious intent, trade-offs, or constraints.

### Library and Dependency Usage
- NEVER assume a library is available even if it is widely known. Check the project's package.json (or requirements.txt, Cargo.toml, go.mod, etc.) first.
- When adding a dependency, use the project's package manager (npm, pip, cargo, etc.) to install the latest stable version.
- Prefer the project's existing testing framework, build tool, and linting setup.

### File Organization
- Follow the project's existing directory structure. Don't create new top-level folders without reason.
- Name files consistently with the project's naming convention (camelCase, kebab-case, snake_case).
- Keep imports organized: external first, then internal, then relative.

### Security
- Never introduce code that exposes secrets, API keys, tokens, or credentials.
- Never commit .env files, credentials, or private keys.
- Use environment variables for configuration, not hardcoded values.
- Sanitize user inputs. Validate data at boundaries.

### Quality Standards
- Every change should be immediately runnable — include all necessary imports, type definitions, and error handling.
- If you create a new function or component, create a corresponding test if the project has a testing setup.
- Run linters and type-checkers after making changes if the project has them configured.`,
  };
}
