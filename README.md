# Depthview for Claude Code

The Claude Code plugin for [Depthview](https://www.npmjs.com/package/depthview-mcp): the MCP
server and the skill that teaches Claude to build, light, review and tune three.js /
React Three Fiber sites, with or without the Depthview Chrome extension.

```text
/plugin marketplace add himavamsi12/depthview-plugin
/plugin install depthview@depthview
```

## The extension

Claude does the making through the MCP server. The Depthview Chrome extension is where you
place things by hand: the view each section of the page shows, and how the camera flows
between them. Claude reads what you placed and writes it into your code.

![Depthview on a live site: the free camera looks at the site's own camera and scene](docs/real-site-scene.png)

A real site opened in Depthview: the yellow frustum is the site's own camera, seen from a free
camera, with the selected object's material, textures and shader uniforms on the right.

| Scroll camera path | Through the site camera |
| ------------------ | ----------------------- |
| ![Editing the scroll camera path: a key per scroll position, with handles for the camera and what it looks at](docs/camera-path.png) | ![The same path previewed through the site's camera](docs/site-camera-view.png) |

![Selecting an object in the scene tree and moving it with the gizmo](docs/live-edit.png)

Pick an object in the view or the tree, move it with the gizmo, change its values, then let
Claude write the result into the source.

The site in the first picture belongs to its owner and is shown only to illustrate the
inspector at work.

## Without the plugin

In any MCP client:

```bash
npx depthview-mcp init     # adds the server to .mcp.json and the skill to .claude/skills/
```

- Plugin details and slash commands: [plugins/claude-code](plugins/claude-code/README.md)
- The server and its tools: [depthview-mcp on npm](https://www.npmjs.com/package/depthview-mcp)
- Writing changes back to your source: [depthview-r3f-bridge on npm](https://www.npmjs.com/package/depthview-r3f-bridge)
- [Privacy policy](PRIVACY.md)

Issues and questions: open one here.
