# Codebase Onboarding AI

Codebase Onboarding AI is a production-quality MVP that turns a GitHub repository URL into a structured onboarding workspace for developers.

Instead of only summarizing code, the app is designed to answer the practical onboarding questions a new contributor has on first contact:

- What does this project appear to do?
- How is it structured?
- Where should I start reading?
- How do the important modules connect?
- What should I run or inspect first?

The product is built as a clean, demo-ready Next.js App Router application with a premium Material UI interface and an OpenAI-first backend analysis pipeline with heuristic fallback.

## Features

- Beautiful landing page with polished SaaS-style visual design
- GitHub repository URL validation and analysis flow
- Optional GitHub token support for private repositories
- Structured onboarding output with:
  - Repository header
  - Project overview
  - Architecture overview
  - Key components
  - Dependency / relationship view
  - Onboarding guide
  - Lightweight repository Q&A panel
- OpenAI-first repository analysis when `OPENAI_API_KEY` is configured
- Heuristic fallback mode when no LLM key is present or the model request fails
- Graceful loading, empty, and error states
- Strong typing with Zod validation

## Tech Stack

- Next.js 16 with App Router
- React 19
- TypeScript
- Material UI 7
- Framer Motion
- Zod
- Native `fetch`

## Architecture Overview

The MVP is intentionally split into a few clean layers:

- `app/`
  - Marketing surface, analysis workspace route, and API route handlers
- `components/`
  - Layout primitives, marketing UI, analysis dashboard sections, and shared surfaces
- `lib/github/`
  - GitHub URL parsing and GitHub REST API access
- `lib/analysis/`
  - Structured analysis schema, heuristics, and orchestration service
- `lib/llm/`
  - OpenAI-first repository analysis orchestration, planning, and schema repair
- `theme/`
  - Custom MUI theme and app-wide presentation shell

Core request flow:

1. User submits a GitHub repository URL
2. `/api/analyze` validates and parses the URL
3. GitHub metadata, languages, tree, README, and important config files are fetched
4. If `OPENAI_API_KEY` is present, OpenAI selects additional files to inspect and synthesizes the structured onboarding analysis
5. If the LLM path is unavailable, heuristics infer stack, architecture, key components, relationships, and onboarding order
6. The analysis workspace renders the typed result object

## Project Structure

```text
app/
  (marketing)/
  analyze/
  api/analyze/
components/
  analysis/
  layout/
  marketing/
  shared/
hooks/
lib/
  analysis/
  github/
  llm/
  utils/
theme/
types/
```

## Local Setup

### Requirements

- Node.js 22+ recommended
- npm 10+

### Install

```bash
npm install
```

### Environment Variables

Create a local `.env.local` file or copy values from `.env.example`.

```bash
GITHUB_TOKEN=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.4
```

Notes:

- `GITHUB_TOKEN` is optional but recommended to reduce public API rate-limit issues and to give the server default access to private repositories it can read
- `OPENAI_API_KEY` is optional; without it the app falls back to heuristic mode
- `OPENAI_MODEL` is optional and defaults to `gpt-5.4`
- End users can also provide their own GitHub token in the UI; it is stored only in the current browser session and is never placed in the URL

### Run in Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm start
```

## Analysis Strategy

### OpenAI-First Mode

If `OPENAI_API_KEY` is configured, the app uses a staged LLM pipeline:

1. fetch repository metadata, languages, recursive tree, README, and a bootstrap set of manifests/config files
2. ask OpenAI which additional files should be inspected for architecture, setup, runtime behavior, and onboarding
3. fetch those files from GitHub
4. ask OpenAI to synthesize the full typed analysis object
5. if the first LLM response is malformed, run a repair pass to coerce it back into the required schema

This path is responsible for the primary analysis result, not just text polish.

### Heuristic Fallback Mode

If no `OPENAI_API_KEY` is present, or if the OpenAI request fails, the app falls back to deterministic heuristics based on:

- repository metadata
- language breakdown
- recursive file tree
- README contents
- `package.json`
- common config files such as `next.config.*`, `tsconfig.json`, `pnpm-workspace.yaml`, `turbo.json`, `.env.example`, and similar setup files

The fallback still infers:

- probable tech stack
- probable project purpose
- likely entry points
- major architectural modules
- important files/directories
- simplified module relationships
- quick-start commands
- reading order for onboarding

## API Contract

The backend returns a typed analysis object shaped like:

```ts
{
  repo: {
    name: string;
    owner: string;
    url: string;
    description?: string;
    stars?: number;
    forks?: number;
    primaryLanguage?: string;
    languages?: string[];
  };
  overview: {
    summary: string;
    probablePurpose: string;
    stack: string[];
  };
  architecture: {
    summary: string;
    entryPoints: string[];
    modules: Array<{
      name: string;
      description: string;
      paths: string[];
    }>;
  };
  keyComponents: Array<{
    name: string;
    path: string;
    role: string;
  }>;
  relationships: Array<{
    source: string;
    target: string;
    label?: string;
  }>;
  onboarding: {
    quickStart: string[];
    readingOrder: string[];
    firstThingsToInspect: string[];
    setupNotes: string[];
  };
  raw?: {
    readme?: string;
    importantFiles?: string[];
  };
}
```

Validation lives in `lib/analysis/schema.ts`.

## Scripts

```bash
npm run dev
npm run build
npm start
npm run lint
npm run typecheck
npm run format
```

## Limitations

- Uses GitHub API access only; it does not clone repositories locally
- Even in OpenAI-first mode, this is still evidence-based repo analysis, not a full semantic code graph or AST indexer
- Large repositories may hit GitHub API limits or tree truncation limits
- Relationship mapping is intentionally simplified for MVP clarity
- Q&A is lightweight and onboarding-focused, not a full repository chatbot
- Heuristic fallback is still used when no key is configured or the model call fails

## Future Improvements

- Deeper per-file code analysis for important modules
- Better monorepo package relationship inference
- Streaming analysis progress updates
- Richer repository Q&A backed by structured context retrieval
- Visual graph layout for module relationships
- Repository comparison and multi-repo onboarding packs

## Verification

The following checks were run successfully:

```bash
npm run typecheck
npm run lint
npm run build
```
