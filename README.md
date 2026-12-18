# diffx

This fork of [wong2/diffx](https://github.com/wong2/diffx) supports multi-round code reviews with AI agents.

- **Threaded discussions** — Reply inline with **You** and **AI** labels and copy the full conversation.
- **Comment navigation** — Use the toolbar arrows to jump between threads in code order. Refresh to return to the selected comment.
- **Saved reviews** — Use `--comments-file ~/review.json` to resume a discussion after restarting Diffx.

![screenshot](https://raw.githubusercontent.com/wong2/diffx/main/screenshot.png)

## Install

```bash
git clone https://github.com/bugmakerrrrrr/diffx.git
cd diffx
pnpm install --frozen-lockfile
pnpm build
npm install -g .
```

## Usage

Run `diffx` in any Git repository to open the review in your browser.

### Options

```
diffx [options] [-- <git-diff-args>]

Options:
  -p, --port <port>       Server port (defaults to an available port)
  --no-open               Don't auto-open browser
  --comments-file <path>  Load and save comments as JSON (in memory by default)

Examples:
  diffx                          # Review working tree changes
  diffx -p 8080                  # Use custom port
  diffx -- HEAD~3                # Diff against 3 commits ago
  diffx -- main..HEAD            # Diff between branches
  diffx -- --cached -- src/      # Staged changes in src/
```

## Features

- **Split / Unified view** — Toggle between side-by-side and inline diff
- **Syntax highlighting** — Powered by Shiki with GitHub themes
- **File tree** — Hierarchical file browser with search filter and file change-type icons
- **Inline comments** — Click the `+` button on any line to add a review comment
- **Comment replies** — Click **Reply** to follow up. Press Ctrl/⌘ + Enter to send or Esc to cancel.
- **Comment status tracker** — Sidebar widget showing open, replied, and resolved comment counts with click-to-navigate links
- **Copy comments** — One-click copy all comments as structured XML for AI coding agents
- **Image preview** — Side-by-side comparison for added, modified, and deleted images
- **Viewed tracking** — Mark files as reviewed to track progress
- **Staged / Untracked toggles** — Choose which changes to include
- **Custom diff commands** — Pass any `git diff` arguments after `--`
- **EditorConfig support** — Respects `.editorconfig` for per-file tab size
- **Persistent settings** — Your preferences are saved across sessions

## Comment Output Format

When you click "Copy comments", the output is structured XML optimized for AI agents:

```xml
<code-review-comments>
<file path="src/utils/parser.ts">
<comment line="42">
<code>+ const parsedToken = tokenize(input)</code>
Rename `x` to `parsedToken` for clarity.
<reply author="ai">Should the helper use the same name?</reply>
<reply author="user">Yes, please update both.</reply>
</comment>
<comment line="15">
<code>- if (input != null) {</code>
This null check removal may cause a bug when `input` is undefined.
</comment>
</file>
</code-review-comments>
```

Each comment includes the commented code line with a `+`/`-` prefix indicating whether it's an added or removed line.

## Agent Skills

Install the diffx skills to use diffx directly from your AI coding agent:

```bash
npx skills add bugmakerrrrrr/diffx
```

The review workflow uses two commands:

1. **`/diffx-start-review`** — Launches the diffx server and opens the browser. Review your changes and leave inline comments.
2. **`/diffx-finish-review`** — The agent fetches all comments from the running diffx server via API, applies the requested changes, and marks each comment as resolved. The browser UI updates in real time as comments are resolved.

## License

MIT
