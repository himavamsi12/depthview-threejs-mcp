# Depthview privacy policy

_Last updated: 29 November 2026_

Depthview is a Chrome extension for inspecting the 3D scene of a web page. This policy covers
the extension and its local helper server (`depthview-mcp`).

## What Depthview collects

**Nothing, by default.** Depthview has no account, no analytics, no tracking and no server of
its own. Screenshots, scene data and the changes you make stay in your browser tab and are
discarded when you close the inspector.

## What is stored on your computer

In `chrome.storage.local`, on your computer only:

- camera animation keys you save for a page (keyed by the page address);
- your own Anthropic API key, only if you choose to enter one (not needed: the assistant works
  without it);
- a random install ID, made the first time you use the assistant. It identifies the install,
  not you, and is used only to count the free assistant questions;
- the pairing with the local helper server (its port and a token), only if you pair, so that
  you type the pairing code once.

Remove them by removing the extension. The key can also be cleared in the assistant, and the
pairing is forgotten when you disconnect the AI agent in Depthview.

By the local helper server, in `~/.depthview/trusted.json` on your computer only (readable by
your user account alone): a SHA-256 hash of each pairing token it has issued. The tokens
themselves are not kept. Disconnecting in Depthview removes the entry; deleting the file
forgets every pairing.

## When data leaves your computer

Only in these cases, and only after you act:

1. **AI assistant (optional, only when you ask it something).** Your question is sent with facts
   read from the page you are inspecting: object names, numbers, texture names and sizes, the
   shader code of the selected object, and any image you attach yourself. When you press
   **Build with the assistant** in the Studio node panel, it is also sent a picture of the scene
   as it is drawn in your tab and the reference picture you dropped there, so that it can choose
   the settings. The page's own texture files and 3D model files are never sent. By default it goes to Depthview's assistant service
   (`depthview-ai-proxy.depthview.workers.dev`, run on Cloudflare), which passes it to Anthropic
   to answer and keeps nothing of your question. The install ID is sent with it. The service
   keeps one number, keyed by the install ID or the IP address: how many free questions it has
   answered. Cloudflare may log the request's IP address for rate limiting and abuse protection. If you enter your own Anthropic API key, questions go straight to Anthropic
   (`api.anthropic.com`) instead. Anthropic handles them under
   [its privacy policy](https://www.anthropic.com/legal/privacy).
2. **Local helper server (optional).** If you pair the extension with `depthview-mcp` by typing
   its pairing code, the extension talks to it over a WebSocket on `127.0.0.1`, which never leaves
   your computer. The pairing token is sent only to that server. That server reads and writes
   files only inside the project folder you start it in. When your AI agent asks it for the
   Studio panel's task, it hands the agent what you set there, the reference picture included:
   that stays on your computer, with the agent you run. The server makes a network request in
   two cases only, each when your AI agent calls the tool for it: searching and downloading
   free models and textures from Poly Haven (`find_assets`, `import_asset`: the search words
   are sent), and reading a reference website you name (`capture_reference`, and
   `open_preview` for your own page), which loads that page in a browser on your computer
   with a clean profile, as a visit to it.

Depthview never sells data, never uses it for advertising, and never transfers it for any
purpose other than the feature you used.

## Permissions

- `activeTab`, `scripting`: the inspector is added to a tab only when you click the toolbar icon.
- `storage`: the local storage described above.
- `https://api.anthropic.com/*`: the optional AI assistant.
- A small script runs on every page as it loads, so three.js renderers can be found before the
  page draws. It reads nothing and sends nothing until you open the inspector on that page.

## Contact

Questions or requests: open an issue at https://github.com/himavamsi12/depthview-threejs-mcp/issues.
