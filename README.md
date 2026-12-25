# SaiTama official website

The website of SaiTama, a hackathon team of five full-stack engineers. One continuous scroll through a hackathon weekend, from Friday 9 pm to Sunday sunrise.

- Approved design: https://claude.ai/artifact/9MpbLZ8BrvoZUp8MpPEGp3
- Local design reference: [design/reference](design/reference/README.md)

## Run it

Needs Node 26 (see `.nvmrc`).

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command                | What it does                                 |
| ---------------------- | -------------------------------------------- |
| `npm run lint`         | ESLint                                       |
| `npm run typecheck`    | Generates Next.js route types and runs `tsc` |
| `npm run test`         | Vitest, single run                           |
| `npm run build`        | Production build                             |
| `npm run format`       | Prettier, writes changes                     |
| `npm run format:check` | Prettier, reports only                       |

## Where things are

| Read this                                      | For                                             |
| ---------------------------------------------- | ----------------------------------------------- |
| [docs/product.md](docs/product.md)             | What the site is, its content, open questions   |
| [docs/architecture.md](docs/architecture.md)   | Code structure, rendering, the canvas engine    |
| [docs/design-system.md](docs/design-system.md) | Colours, type, motion, breakpoints              |
| [docs/workflow.md](docs/workflow.md)           | Specs, tickets, branches, commits, subagents    |
| [docs/decisions.md](docs/decisions.md)         | Choices made and why                            |
| [specs/README.md](specs/README.md)             | The full list of specs and their Linear tickets |
