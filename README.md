# Hermthropic

A layout switcher for Hermes Desktop, forked from [Nevermore’s Hermthropic](https://github.com/nevermore131315/hermthropic). The original Claude-inspired design remains the default. The screenshots below show that original design.

Choose **Settings → Plugins → Hermthropic → Layout skin** or use Hermes’ native theme picker. All three share Projects, pins and the same chat sessions. Light and dark mode are independent of layout.

| Skin | Classic workspace |
| --- | --- |
| Hermthropic | Original serif conversation, centered greeting and 680px reading column |
| Studio | Adaptive navigation tiles, 880px column, left-aligned greeting and rounded composer |
| Slate | Compact list, 1120px column, striped full-width prompts and native dock |

These are skins, not replacements for the application shell. **Use Classic for layout changes.** The redesigned interface gets the color palettes and Projects, not the Classic layout rules.

Unofficial. Not affiliated with, endorsed by or sponsored by Anthropic or Nous Research. It contains no Anthropic fonts, icons or code.

![New chat](docs/new-chat-dark.png)

| Project page | Chat, light mode |
| --- | --- |
| ![Project page](docs/project-dark.png) | ![Chat in light mode](docs/chat-light.png) |

## What you get

- A flat, neutral palette for light and dark mode, with serif replies and titles.
- A short sidebar. Anything it doesn't list, including pages from other plugins, folds under **More**.
- A **Projects** page, and a page for each project with its own message box, chats, instructions and files. Ctrl-click opens a project in its own tab.
- A greeting on new chats. Add your name in Settings > Plugins > Hermthropic.

## Install the experimental fork

This branch shares the upstream plugin ID. Do not install both copies together. The default branch may still contain only the upstream design. Review the feature branch and pin its full commit SHA:

```bash
ref=$(git ls-remote https://github.com/kragebein/hermthropic.git refs/heads/feature/layout-skins | cut -f1)
[ "${#ref}" -eq 40 ] && hermes plugins install kragebein/hermthropic --ref "$ref" --enable
```

Then switch it on in Hermes Desktop under **Capabilities > Plugins**. It selects its own theme the first time it runs. To go back, switch it off there.

**Use the classic layout for the full look.** In Hermes' redesigned layout you get the palette and the Projects page only.

**In the browser:** upstream supports the official Hermes Webapp. A web page can't open your file manager, so **Open** on a project lists its files there instead, and clicking one downloads it.

Upstream targets Hermes 1.0.3+. This fork targets the Hermes 1.1.1 Desktop SDK. The picker and styles have an isolated Chromium test; live Desktop and Webapp testing is still required.

## What it touches

- It restyles Hermes' own sidebar, tabs, message box and chat with CSS that targets the app's internal markup. A Hermes update can break parts of the look.
- It handles clicks on its own Search and More rows, and on the project name it adds to a chat's tab.
- On a project page, **Instructions** reads and writes that project's instruction file (such as `AGENTS.md`), and **Attach**, **Add folder** and **Files** use Hermes' file picker and folder opener. In the browser, the plugin shows its own folder window, which can also make a new folder, and reads and saves through your Hermes server.
- It creates, edits and archives Hermes projects, and starts chats in them, only when you ask it to.
- Pins, sort order and your name stay in the plugin's own storage. It makes no network requests of its own.

## Works well with

[Emoji Shortcodes](https://github.com/nevermore131315/emoji-shortcodes), for `:skull:` in the message box.

## Development

The plugin is one file, `desktop/plugin.js`. After changing anything in `fonts/`, run `node tools/embed-fonts.mjs`.

Add a skin factory to `skins()` with a unique name and its own layout CSS. Do not modify `theme()` or append styles to the original layout. Hermes owns selection and persistence. Keep Classic-only rules out of the redesigned shell.

Run `hermes plugins validate .` and `node tools/test-skins.mjs` (development dependencies: `playwright-core`, Chromium, `react@19`, `react-dom@19`, `esbuild`; set `CHROME` to the executable and `TEST_DEPS` to the directory containing `node_modules`). The browser test mounts the real settings component against a small SDK fixture. It does not exercise a live gateway. Before releasing, verify switching with a draft in progress, plugin disable/re-enable, restart persistence, narrow sidebars, project navigation and approval prompts in both shells.

## Licence

MIT. The bundled font and icons have their own licences, listed in [THIRD_PARTY.md](THIRD_PARTY.md).
