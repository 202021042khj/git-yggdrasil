<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg" />
  <img src="docs/assets/logo.svg" width="128" alt="Yggdrasil logo" />
</picture>

# Yggdrasil

**Rewrite git history by dragging the commit graph.**<br/>
No commands to memorize, and every step can be undone with <kbd>⌘Z</kbd>.

**English** · [한국어](README.ko.md)

[![CI](https://github.com/202021042khj/git-yggdrasil/actions/workflows/ci.yml/badge.svg)](https://github.com/202021042khj/git-yggdrasil/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/202021042khj/git-yggdrasil?label=release&color=4a6b4f)](https://github.com/202021042khj/git-yggdrasil/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/202021042khj/git-yggdrasil/total?color=b5674b)](https://github.com/202021042khj/git-yggdrasil/releases)
![Platforms](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-1c1b19)
![Languages](https://img.shields.io/badge/i18n-English%20%7C%20한국어-6f8f75)
[![License: MIT](https://img.shields.io/badge/license-MIT-4a6b4f)](LICENSE)
[![Stars](https://img.shields.io/github/stars/202021042khj/git-yggdrasil?style=flat&color=e3b341)](https://github.com/202021042khj/git-yggdrasil/stargazers)

<br/>

[**⬇ Download**](#-download) &nbsp;·&nbsp; [Features](#-features) &nbsp;·&nbsp; [How it works](#-how-it-works) &nbsp;·&nbsp; [Build from source](#-build-from-source)

<br/>

<img src="docs/assets/en/demo.gif" width="880" alt="Dragging a commit onto another branch, choosing Copy (cherry-pick), then undoing with ⌘Z" />

</div>

<br/>

## ✨ Why Yggdrasil

> Git is a tree. You should be able to touch it.

- **🌳 Drag, don't type.** Drop a commit onto a branch to move or copy it. Drop a branch onto another to merge or rebase. A ghost preview shows the result before you let go.
- **🛟 Safe by design.** History edits are computed with `git merge-tree` without touching your working tree. If something would conflict, **nothing changes** and you're told which files.
- **↩️ Undo everything.** Every operation is logged with the exact git command it ran, and <kbd>⌘Z</kbd> / <kbd>⇧⌘Z</kbd> walk back and forth through them.
- **🎓 Learn git as you go.** Each drop target and menu item shows the real command (`git cherry-pick …`, `git rebase --onto …`). Copy them into your terminal anytime.

<br/>

## ⬇ Download

| | File | Notes |
|---|---|---|
| <img src="https://cdn.simpleicons.org/apple/1c1b19" width="16" /> **macOS · Apple Silicon** | [Yggdrasil-mac-arm64.dmg](https://github.com/202021042khj/git-yggdrasil/releases/latest/download/Yggdrasil-mac-arm64.dmg) | macOS 12+ |
| <img src="https://cdn.simpleicons.org/apple/1c1b19" width="16" /> **macOS · Intel** | [Yggdrasil-mac-x64.dmg](https://github.com/202021042khj/git-yggdrasil/releases/latest/download/Yggdrasil-mac-x64.dmg) | macOS 12+ |
| 🪟 **Windows** | [Yggdrasil-windows-setup.exe](https://github.com/202021042khj/git-yggdrasil/releases/latest/download/Yggdrasil-windows-setup.exe) | Windows 10+ (x64) |
| 🐧 **Linux** | [Yggdrasil-linux-x64.AppImage](https://github.com/202021042khj/git-yggdrasil/releases/latest/download/Yggdrasil-linux-x64.AppImage) | `chmod +x` then run |

Requires [git](https://git-scm.com/downloads) 2.38 or later on your `PATH`.

<details>
<summary><b>First launch: “can't be opened” / “Windows protected your PC”</b></summary>

<br/>

Yggdrasil isn't code-signed yet, so your OS asks for confirmation once.

**macOS (15 Sequoia or later)**
1. Open the app. When “Yggdrasil” Not Opened appears, click **Done** (don't move it to the Trash).
2. Open **System Settings › Privacy & Security**, scroll to **Security**, and click **Open Anyway** next to Yggdrasil.
3. Confirm with your password or Touch ID. From now on it opens normally.

If macOS says the app “is damaged”, run this once:

```bash
xattr -dr com.apple.quarantine /Applications/Yggdrasil.app
```

**Windows**
1. SmartScreen shows “Windows protected your PC”. Click **More info**.
2. Check the app name is Yggdrasil, then click **Run anyway**.

Every release lists a SHA-256 checksum next to each file on the [Releases](https://github.com/202021042khj/git-yggdrasil/releases) page, so you can verify what you downloaded.

</details>

<br/>

## 🧭 Features

<table>
<tr>
<td width="50%" valign="top">

### Drag to rewrite history
Drag a commit onto a branch label. Every place you can drop lights up, the resulting graph is drawn as a ghost, and the git commands are shown before you let go.

</td>
<td width="50%"><img src="docs/assets/en/drag.jpg" alt="Dragging a commit with a ghost preview" /></td>
</tr>
<tr>
<td><img src="docs/assets/en/menu.jpg" alt="Drop menu with Move, Copy and Merge and their git commands" /></td>
<td valign="top">

### Choose what happens on drop
When more than one thing makes sense, a menu opens right where you let go. Each choice shows the git command it will run. Pick with a number key, or press <kbd>Esc</kbd> to cancel.

</td>
</tr>
<tr>
<td valign="top">

### Every step is logged and undoable
The activity log lists each operation with the exact git command. Press <kbd>⌘Z</kbd> to step back and <kbd>⇧⌘Z</kbd> to redo. Old branch positions are kept under <code>refs/yggdrasil/backup/</code>.

</td>
<td><img src="docs/assets/en/result.jpg" alt="Activity log after a cherry-pick, ready to undo" /></td>
</tr>
<tr>
<td><img src="docs/assets/en/rebase.jpg" alt="Clean up commits dialog" /></td>
<td valign="top">

### Clean up commits (interactive rebase)
Reorder, reword, squash, fixup or drop commits in one dialog, preview the result, then apply. Works on branches you haven't checked out, branches with merge commits, and branches that start at the root commit.

</td>
</tr>
<tr>
<td valign="top">

### Built-in conflict editor
When a merge, rebase or cherry-pick stops on a conflict, a banner appears. Pick **A**, **B** or **both** for each hunk, see the result live, then continue or abort.

</td>
<td><img src="docs/assets/en/conflict.jpg" alt="Conflict editor" /></td>
</tr>
<tr>
<td><img src="docs/assets/en/diff.jpg" alt="Side-by-side diff" /></td>
<td valign="top">

### Diff, history and blame
Unified or side-by-side diffs, whitespace ignore, before/after images, file history that follows renames, and line-by-line blame.

</td>
</tr>
<tr>
<td valign="top">

### Find anything with <kbd>⌘K</kbd>
Jump to any commit by message, author or hash, or to any file in the repository.

</td>
<td><img src="docs/assets/en/search.jpg" alt="⌘K search" /></td>
</tr>
<tr>
<td><img src="docs/assets/en/dark.jpg" alt="Dark theme" /></td>
<td valign="top">

### Light & dark, English & 한국어
Follows your system theme and language, or pick them in Settings (<kbd>⌘,</kbd>). Fully keyboard-accessible and screen-reader friendly.

</td>
</tr>
</table>

<details>
<summary><b>Everything else Yggdrasil can do</b></summary>

<br/>

| Area | What you can do |
|---|---|
| **Everyday** | Stage / unstage files, hunks or single lines · commit, amend, commit selected paths · commit straight to a branch you haven't checked out · fold staged changes into an earlier commit (fixup) · discard changes · stash by dragging (a conflicted pop can drop the stash once resolved, or be aborted) · checkout, new branch, delete branch |
| **History** | Cherry-pick (one or many) · move commits · rebase a branch · merge · squash, reorder, drop · revert · reset (soft / mixed / hard) · move branch pointers · split a commit |
| **Remotes** | Clone · fetch / pull / push (drag a label onto the remote lane; pull works on branches that aren't checked out too) · add / rename / remove remotes · set upstream · delete remote branches · tags (create, move, delete, push) |
| **GitHub** | Sign in with Device Flow · clone your repos · publish a repo · open a PR from a branch · list PRs with review and check status · check out `pr/<number>` |
| **Recovery** | Find lost commits from the reflog and app backups (`refs/yggdrasil/backup/`) · restore as a branch, copy, or reset to them |
| **Signing** | GPG / SSH commit signing follows your git config, and every commit the app writes (rewrites included) is signed · verified / unverified / unsigned badge on the selected commit · turn signing on or off per repository in Settings |
| **Bisect** | Mark a good and a bad commit in the graph and Yggdrasil checks out the midpoint each step · good / bad / skip from the banner with a remaining-steps estimate · good, bad and current commits highlighted · selects the first bad commit when found · Finish (reset) returns to your branch (bisect steps aren't on the ⌘Z stack) · picks up a bisect started in a terminal |
| **Patches** | Save one or more commits as a patch file or copy them to the clipboard (format-patch) · save uncommitted or staged changes as a diff · File > Apply Patch… runs `git am --3way` for mbox patches (undoable with ⌘Z, conflicts use the in-progress banner) or `git apply` for plain diffs (checked first) |
| **.gitignore** | Right-click an untracked file: ignore this file, all `*.ext`, or its folder (escaped, appended to the repo-root `.gitignore` without duplicates) or ignore only for you (`.git/info/exclude`) · tracked file: Stop Tracking and Ignore (`git rm --cached`, staged as a deletion) · Edit .gitignore… dialog with add/remove, live matching-files preview and "why is this ignored?" (`git check-ignore -v`) · all undoable with ⌘Z |
| **Git hooks** | Commits, rewording, committing to another branch, fixups and new messages in Clean up commits run `pre-commit` / `commit-msg` like git does (even when the app writes commits itself), push runs `pre-push` · a failing hook changes nothing and its output appears in the error · Settings shows installed hooks, the hooks folder (`core.hooksPath` / husky) and a per-repository "skip hooks" (`--no-verify`) switch |
| **Repositories** | Open any folder, even one without git (**Start git** runs `git init`) · submodules · worktrees · Git LFS indicators · large repos load 400 commits at a time |
| **Other hosts** | HTTPS sign-in for GitLab, Bitbucket and self-hosted servers via your system git credential helper · clear explanations for SSH, host key and permission errors |

</details>

<br/>

## 🔍 How it works

```mermaid
flowchart LR
    A["Drag commit<br/>onto branch"] --> B["Plan in memory<br/>git merge-tree + commit-tree"]
    B -->|clean| C["Move the branch ref<br/>(backup kept)"]
    B -->|conflict| D["Change nothing<br/>show conflicting files"]
    C --> E["Graph redraws<br/>⌘Z ready"]
```

- History edits are **planned in memory**, so they work on branches you haven't checked out, and a conflict never leaves your repository half-changed.
- When the current branch moves, the working tree is updated with `git reset --keep` (your local changes stay; git refuses if they'd be overwritten).
- Before every operation, the old branch positions are saved under `refs/yggdrasil/backup/`.
- Operations started in a terminal (a paused rebase, a merge with conflicts) are picked up as they are.

<details>
<summary><b>Privacy & security</b></summary>

<br/>

- Yggdrasil runs your installed `git`. It doesn't send your code anywhere.
- GitHub tokens are encrypted with your OS keychain (Electron `safeStorage`) and passed to git **only through an environment variable, only for github.com**, never as a command argument.
- Passwords for other hosts go straight into your system git credential helper. Yggdrasil keeps no copy.
- Commit signing uses gpg-agent / ssh-agent. Yggdrasil never reads private keys or passphrases, and only writes signing settings to the repository config after you confirm.
- The renderer is sandboxed with context isolation, and navigation and new windows are blocked.

</details>

<br/>

## ⌨️ Shortcuts

| Keys | Action | | Keys | Action |
|---|---|---|---|---|
| <kbd>⌘O</kbd> | Open a folder | | <kbd>⌘K</kbd> | Search commits & files |
| <kbd>⌘⇧O</kbd> | Clone from URL | | <kbd>⌘,</kbd> | Settings |
| <kbd>⌘Z</kbd> | Undo last operation | | <kbd>⇧⌘Z</kbd> | Redo |
| <kbd>⌘↵</kbd> | Commit | | <kbd>Esc</kbd> | Cancel drag / close menu |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> | Move through the graph | | <kbd>⇧F10</kbd> | Context menu for the focused item |
| <kbd>⌘+</kbd> / <kbd>⌘−</kbd> | Zoom the graph in / out | | <kbd>⌘0</kbd> | Reset graph zoom to 100% |
| <kbd>Ctrl</kbd> + scroll · pinch | Zoom the graph at the pointer | | | |

Graph zoom (30–200%) only scales the commit graph and is remembered per repository; the whole-app size is the **Text size** slider in Settings.

On Windows and Linux, use <kbd>Ctrl</kbd> instead of <kbd>⌘</kbd>.

<br/>

## 🛠 Build from source

```bash
git clone https://github.com/202021042khj/git-yggdrasil.git
cd git-yggdrasil
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Run with hot reload |
| `npm test` | Unit & integration tests (Vitest) |
| `npm run e2e` | End-to-end tests on the real app (Playwright) |
| `npm run typecheck` · `npm run lint` | TypeScript · Biome |
| `npm run dist` | Package installers into `dist/` |

**Stack:** Electron · React 19 · TypeScript · electron-vite · Vitest · Playwright · Biome

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the code layout and [docs/RELEASE.md](docs/RELEASE.md) for how releases are built. Releases are cut by release-please from the commit messages (version and [CHANGELOG](CHANGELOG.md)); GitHub Actions then builds, smoke-tests and attaches macOS, Windows and Linux installers to a draft release.

<br/>

## 🤝 Contributing

Bug reports, ideas and pull requests are welcome.

1. Open an [issue](https://github.com/202021042khj/git-yggdrasil/issues) to describe the bug or idea.
2. Fork, create a branch, and make sure `npm run typecheck && npm run lint && npm test` pass.
3. Open a pull request. CI runs the same checks plus the E2E suite.

Every user-facing string lives in `src/shared/i18n/` (`ko.ts` and `en.ts` must have the same keys). Translations for new languages are very welcome.

<br/>

## 📄 License

[MIT](LICENSE) © 202021042khj. Use it, change it, ship it. Just keep the copyright notice.

<br/>

<div align="center">

**If Yggdrasil makes git a little friendlier for you, a ⭐ helps others find it.**

<sub>Named after the world tree of Norse mythology, whose branches hold every world together.</sub>

</div>
