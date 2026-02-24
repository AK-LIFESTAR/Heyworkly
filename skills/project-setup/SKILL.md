---
name: project-setup
description: Scaffold new projects with best practices, tooling, and configuration
version: 1.0.0
author: HeyWorkly
category: productivity
tags: [scaffold, project, setup, boilerplate, configuration, tooling]
operators: [filesystem, shell]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 90%
---
# Project Setup

## Overview
Scaffold new software projects with best-practice folder structure, tooling configuration, and development environment setup.

## Instructions
1. Determine project type: {{projectType}} (web-app, api, library, cli, monorepo)
2. Choose technology stack:
   - Language: {{language}} (TypeScript, Python, Go, Rust)
   - Framework: {{framework}} (React, Next.js, FastAPI, Express, etc.)
3. Create project structure:
   - Source directories (src/, lib/, tests/)
   - Configuration files (tsconfig, eslint, prettier)
   - Package management (package.json, requirements.txt, go.mod)
   - Git configuration (.gitignore, .editorconfig)
   - CI/CD templates (.github/workflows/)
   - Documentation (README.md, CONTRIBUTING.md)
4. Initialize development environment:
   - Run package manager install
   - Set up linting and formatting
   - Create initial test file
   - Set up git repository
5. Add starter code:
   - Entry point file with hello world
   - Basic test that passes
   - Type definitions if applicable
6. Generate README with:
   - Project description
   - Getting started instructions
   - Development commands
   - Project structure overview

## Parameters
- **projectType**: Type of project (default: web-app)
- **language**: Programming language (default: typescript)
- **framework**: Framework to use (optional)
- **projectName**: Project name (required)
- **outputPath**: Where to create the project (default: current directory)

## Safety
- Creates new files only, never overwrites existing
- Asks before running install commands
- Uses latest stable versions of dependencies
