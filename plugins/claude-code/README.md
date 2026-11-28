# Depthview plugin for Claude Code

One install gives Claude Code the Depthview MCP server, the skill that teaches the workflow,
and the slash commands the server provides:

```text
/plugin marketplace add himavamsi12/depthview-threejs-mcp
/plugin install depthview@depthview
```

Start Claude Code in your three.js / React Three Fiber project (the server reads and edits files
in the folder Claude Code runs in), open your dev site in Chrome, click the Depthview icon, then
run `/mcp__depthview__pair` or ask Claude to "pair with Depthview".

Slash commands, from the server's MCP prompts:

| Command                          | What it does                                             |
| -------------------------------- | -------------------------------------------------------- |
| `/mcp__depthview__pair`          | Pair with the inspector and summarise the scene          |
| `/mcp__depthview__build-site <brief>` | Build a finished 3D page from nothing, reviewed until clean |
| `/mcp__depthview__second-opinion` | A fresh agent judges the page from its pictures alone |
| `/mcp__depthview__tune <goal>`   | Change the live scene towards a goal, checking each step |
| `/mcp__depthview__apply`         | Write every inspector change into the source             |
| `/mcp__depthview__performance`   | Measure the scene and name the biggest costs             |
| `/mcp__depthview__test`          | Audit the page for visual bugs across the scroll         |
| `/mcp__depthview__effect <what>` | Add particles, smoke, clouds, fog or a shader effect     |

`skills/depthview/` holds the skill: `SKILL.md` and the reference guides in `references/`.
The same files ship inside the `depthview-mcp` npm package.

Without the plugin, `npx depthview-mcp init` in the project sets up the same server and skill.
