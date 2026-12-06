<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/faizankhan789/codebase-flow-video/main/assets/logo-dark.png">
    <img src="https://raw.githubusercontent.com/faizankhan789/codebase-flow-video/main/assets/logo-light.png" alt="codebase-flow-video" width="420">
  </picture>
</h1>

<p align="center"><strong>Your codebase, explained in one video. Checked against the real code.</strong></p>

<p align="center">
  <img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-0a0f1e">
  <img alt="Version" src="https://img.shields.io/badge/renderer-2.1.0-3b82f6">
  <img alt="Node" src="https://img.shields.io/badge/node-18%2B-339933?logo=nodedotjs&logoColor=white">
  <img alt="Formats" src="https://img.shields.io/badge/output-16%3A9%20%C2%B7%201%3A1%20%C2%B7%209%3A16-a855f7">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-22c55e">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#scenes-that-fit-the-code">Scenes</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#requirements">Requirements</a> ·
  <a href="https://faizankhan789.github.io/codebase-flow-video/">Launch site</a>
</p>

[![codebase-flow-video explaining itself: agents tracing the code, a cited FLOW.md step, checks, the frame check and the finished video](docs/assets/promo-poster.jpg)](docs/assets/promo-16x9.mp4)

`codebase-flow-video` is a Claude Code plugin (and Claude Code skill) that reads your project with a code graph, checks every claim against the code, and turns it into an animated codebase explainer video that **shows the product working**: agents talking and calling tools, a chat answering with sources, requests being checked, records changing as they move through a pipeline, real screenshots of your app. It uses your brand colours and fonts on a white background by default (pick any colour and every scene adapts), with translucent glass cards and gradient badges, adds an original music track, and renders 16:9, 1:1 and 9:16, with a post ready to share.

**Nothing is skipped.** Every entry point the code graph finds, and every step and branch in the map, must be shown in the video or listed as deliberately left out with a reason; the tools refuse to finish otherwise. Big projects become chapters, one per pipeline.

The video above was rendered by the plugin itself, from a hand-written storyboard. ([launch site](https://faizankhan789.github.io/codebase-flow-video/))

## Install

```bash
/plugin marketplace add faizankhan789/codebase-flow-video
/plugin install codebase-flow-video@codebase-flow-video
```

Then ask, inside any project: *"Make a video of how this codebase works."* Or give it a link: *"Make a video of https://github.com/owner/repo"* (cloned and analysed) or *"Make a launch video of https://my-product.com"* (a tour of the live site). It runs wherever Claude Code runs: the CLI, the VS Code and JetBrains extensions, the desktop app, and Claude Code on the web (with Node 18+ and ffmpeg available). On first use Claude runs the renderer setup (Playwright + headless Chromium + tree-sitter parsers, about 175 MB).

<details>
<summary>No plugin installer? Copy the skill directly.</summary>

```bash
git clone https://github.com/faizankhan789/codebase-flow-video
rsync -a --exclude node_modules codebase-flow-video/skills/codebase-flow-video/ ~/.claude/skills/codebase-flow-video/
```

Restart Claude Code after copying.
</details>

### Also works with

The skill follows the Agent Skills format and is exposed at each agent's standard discovery path through symlinks to `skills/codebase-flow-video/`.

| Agent | How it finds the skill |
|---|---|
| **Claude Code** | the plugin install above, or `.claude/skills/codebase-flow-video/` |
| **Codex CLI** | `.agents/skills/codebase-flow-video/` |
| **opencode** | `.opencode/skills/codebase-flow-video/` |
| **Gemini CLI / Antigravity** | `.agents/skills/codebase-flow-video/` |
| **Any other agent** | point its custom instructions at `skills/codebase-flow-video/SKILL.md` |

Or with the [`skills`](https://github.com/vercel-labs/skills) CLI: `npx skills add https://github.com/faizankhan789/codebase-flow-video --skill codebase-flow-video`.

> **Windows:** symlinks need `git config core.symlinks true` (or `git clone -c core.symlinks=true`) and Developer Mode; otherwise copy `skills/codebase-flow-video/` into the agent's skill folder.

## Use it

```text
Make a video of how this codebase works.
```

Steer it in plain words or with options:

```text
/codebase-flow-video --style ledger --audience investors --format 1x1
/codebase-flow-video only the checkout pipeline, with real screenshots (--screens)
/codebase-flow-video --music ~/Music/track.mp3        # or --no-music
```

| Option | Values | Default |
|---|---|---|
| `--style` | `auto`, `launch`, `midnight`, `daylight`, `neural`, `ledger`, `storefront`, `clinic`, `terminal`, `boardroom`, `ocean`, `candy` | `auto`: your brand + a preset for your domain |
| `--bg` | `white`, `dark` or any hex colour; cards, text, icons and glows adapt to it | `white` |
| `--audience` | `linkedin`, `clients`, `executives`, `investors`, `developers` | `linkedin` |
| `--format` | `16x9`, `1x1`, `9x16`, `all` | `all` |
| `--screens` | capture the running app (asks first; local/staging, demo data) | off |
| `--music FILE` / `--no-music` | your track / silent | an original generated track |
| `--cut` | `full`, `highlights` (≤ 60 s) | `full` |
| `--export svg,png` | also save every scene frame and every element (avatars, cards, callouts, badges) as SVG and transparent PNG | off |

Everything lands in `flow-video/` in your repo:

```
FLOW.md            every pipeline, step and branch, with file:line and the exact code
storyboard.json    the story: scenes, visuals, style
flow-16x9.mp4      meetings, YouTube        flow-1x1.mp4   LinkedIn feed
flow-9x16.mp4      Reels, Shorts, Stories   share.md       LinkedIn / X post, ready to paste
```

Add `flow-video/` to `.gitignore` if you don't want to commit the videos.

## What people use it for

- **Explain a codebase to new people.** Onboard new developers with a code walkthrough video of the whole system, one chapter per pipeline, or watch it yourself to understand a new codebase before you change it. FLOW.md stays behind as a map of every step, with file and line.
- **Show the architecture moving.** Instead of a static diagram you get a software architecture video: requests, services and records travel through the system like an animated flowchart. The tree-sitter code graph decides what is shown, so this codebase visualization matches what the code really does.
- **Explain an AI system.** Agents built with LangGraph or CrewAI play out as a multi-agent workflow: passing work, calling tools and answering in chat. A RAG pipeline shows its sources, and an ETL pipeline gets data pipeline animation, stage by stage, with its queues and decisions.
- **Start from a link.** Paste a GitHub or GitLab URL to turn a GitHub repo into a video; the repository is cloned and analysed first. Website to video works too: a product URL becomes a tour built from screenshots of the site.
- **Reach people who don't read code.** Make a product launch video for clients, executives, investors and other non-technical stakeholders, a LinkedIn video in 1:1, and a vertical 9:16 cut for Reels and Shorts, with the post written for you. Every scene can also be exported as SVG and transparent PNG.

## Scenes that fit the code

| Your code has… | The video shows |
|---|---|
| LLM agents, planners, tool calls (LangGraph, CrewAI, AutoGen, Agents SDK…) | **agents** thinking, handing off and calling tools, with an activity log |
| A chat assistant or RAG | a **chat** that types, streams the answer and shows its sources |
| API routes with validation | a **request** checked step by step, saved and answered |
| ETL, extraction, enrichment | one **record** changing as it moves through each stage |
| Business branches | a **decision** with every outcome |
| Validations, fraud rules, guardrails | a **checklist** ticking to a verdict |
| Background jobs | a **queue** with workers and retries |
| A web or mobile UI | real **screenshots**, highlights measured from the page |
| A key rule (developer audience) | the real **code**, line by line |
| A section to introduce | a **headline**: big glowing kinetic words with a sparkle and light lines, or moving through a glass orb |
| A product to show off | a **showcase**: the real screen (or a dashboard built from the code) in a tilted 3D glass window with callouts |

The order of the video adapts too: an agent system, a RAG assistant, an API, a data pipeline or a shop each get their own story arc, with chapters per pipeline and the item being processed (an order, a ticket) followed from scene to scene. Layouts adapt to the data (an agent that talks to everyone sits in the middle), and the renderer checks every scene for overlapping elements. A box-and-arrow map is still there for an overview shot. Scene reference: [`references/visuals-guide.md`](skills/codebase-flow-video/references/visuals-guide.md).

## How it works

1. **Graph.** `graph.mjs` indexes the repo with tree-sitter (JavaScript, TypeScript, Python, Go, Java, Ruby, PHP, C#, C++, Rust, Bash): entry points, calls, branches, external services. Claude asks small questions (`calls`, `path`, `branches`, `show`) instead of reading whole files, which keeps token use low on big repos; only changed files are re-parsed.
2. **Map.** Claude traces each entry point to its effects and writes `FLOW.md`: every step and branch with `file:line` and the exact code, plus a Coverage section that reconciles what was found against what was traced.
3. **Verify.** `verify-flow.mjs` checks every cited file, line and quote against the code, fails on any entry point that was neither traced nor listed as out of scope, and flags functions on a traced path that make decisions or call outside services but were left out. A fresh reviewer agent checks what each claim means. A second check compares the storyboard with `FLOW.md`.
4. **Look.** `detect-style.mjs` reads your brand (Tailwind, CSS variables, theme files, Android, Flutter, iOS, web manifest, fonts) and suggests a style preset and scene types from your dependencies. Videos are white by default; ask for dark or a brand background and every element follows. Nothing is ever cut by the frame: scenes that reach the edge are scaled to fit, and the render stops if anything would still be clipped.
5. **Story.** Claude picks a story arc for this kind of system and writes `storyboard.json`: plain-language scenes, each pointing back to `FLOW.md`. The renderer refuses to render if any step or branch is neither shown nor deliberately left out (and prints the coverage), warns on text too long for its slot, samples every scene for overlapping elements, and flags claims ("instantly", "secure", "always") the code does not prove.
6. **Render.** A deterministic engine animates every frame in headless Chromium, `music.mjs` composes a track that changes chord on each scene, and ffmpeg encodes H.264 + AAC. Optional: `capture.mjs` screenshots your running app first.

Run the tools by hand from a clone:

```bash
cd skills/codebase-flow-video
bash renderer/setup.sh
node renderer/render.mjs examples/helpdesk-agents/storyboard.json --out /tmp/demo   # animated scenes
node renderer/graph.mjs index /path/to/repo && node renderer/graph.mjs --repo /path/to/repo summary
node renderer/detect-style.mjs /path/to/repo
node renderer/fetch-source.mjs https://github.com/owner/repo      # or a website URL for a site tour
node renderer/render.mjs examples/launch-demo/storyboard.json --export svg,png --out /tmp/launch
node renderer/verify-flow.mjs /path/to/repo/flow-video/FLOW.md
(cd renderer && npm test)
```

## Requirements

- [Claude Code](https://claude.com/claude-code), or another agent that supports Agent Skills
- Node.js 18+
- ffmpeg on `PATH`: `brew install ffmpeg` (macOS), `sudo apt-get install ffmpeg` (Ubuntu), `winget install ffmpeg` (Windows)

## What's in this repo

- `skills/codebase-flow-video/`: the skill
  - `SKILL.md`: workflow and options
  - `references/`: analysis, verification, storyboard, visuals, screens and share guides
  - `renderer/`: code graph, verifier, style detection, screenshot capture, music, renderer engine and tests
  - `examples/`: example storyboards (fictional products)
- `docs/`: the launch site (GitHub Pages) and video assets
- `.claude-plugin/`: plugin manifest and marketplace catalog
- `.claude/skills/`, `.agents/skills/`, `.opencode/skills/`: symlinks to the skill for other agents

## Credits

- Parsing: [tree-sitter](https://tree-sitter.github.io/) via [`@vscode/tree-sitter-wasm`](https://github.com/microsoft/vscode-tree-sitter-wasm) (MIT)
- Rendering: [Playwright](https://playwright.dev/) + headless Chromium, [ffmpeg](https://ffmpeg.org/)
- Music: composed by `music.mjs` for each video; no samples, nothing to license

## Contributing

Ideas, new scene types, style presets and bug reports are welcome: open an issue or a pull request.

## Star History

<a href="https://www.star-history.com/#faizankhan789/codebase-flow-video&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=faizankhan789/codebase-flow-video&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=faizankhan789/codebase-flow-video&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=faizankhan789/codebase-flow-video&type=Date" />
 </picture>
</a>

## License

MIT
