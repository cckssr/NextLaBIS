# NextLaBIS

NextLaBIS is a modern web interface for the electronic lab notebook and laboratory information management system [openBIS](https://openbis.ch/): fast, accessible and customisable.

The repository is intentionally open and collaborative. While the maintainer is not a full-time software engineer, the goal is to partner with the community to shape an implementation that can be proposed to the official openBIS development team.

## Project Goals

- Deliver a modern UI/UX for openBIS with responsive design, dark-mode friendly palettes, and streamlined navigation.
- Provide configurable masterdata templates that cover the breadth of openBIS object types.
- Enable laboratory teams to manage projects, objects, and datasets with intuitive workflows.
- Maintain a transparent roadmap organised by phases / epics to guide contributors.

![NextLaBIS Dashboard Mockup](docs/images/Dashboard-25_10.png)
_Example dashboard mockup showcasing a clean, card-based layout._

![NextLaBIS Project View Mockup](docs/images/Project_overview-25_10.png)
_Example project view mockup with tabbed navigation and data tables._

![NextLaBIS Object Detail Mockup](docs/images/Object_example-25_10.png)
_Example object detail mockup featuring metadata and related datasets._

## Current Status

See [Project status](docs/status.md) for the current phase, the state of each area and known gaps.

## Quick Start

1. Install Node.js 26.
2. Install dependencies: `cd nextapp && npm install`.
3. Run the app with `npm run dev` (<http://localhost:3000>), or the component library with `npm run storybook` (<http://localhost:6006>).

This shows made-up data. To run NextLaBIS with your own openBIS server, follow the [installation guide](docs/operation/installation.md).

## Documentation

Published at <https://cckssr.github.io/NextLaBIS/>, with the components in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/). The source is in [`docs/`](docs/index.md):

- [Installation](docs/operation/installation.md): run it on a server, connect it to openBIS, upgrade it
- [Architecture](docs/architecture/overview.md): layers, data flow, property system
- [Modules](docs/modules/index.md): what each folder does
- [Workflows](docs/workflows/development.md): building a feature, Git, CI, documentation
- [Decisions](docs/decisions/index.md): what was decided and why
- [Glossary](docs/glossary.md): openBIS and project terms

## Repository Structure

```
NextLaBIS/
├── nextapp/     # Next.js application and Storybook
├── docs/        # Documentation pages (Markdown)
├── packaging/   # Container image and archive of a release
├── docs-site/   # Builds docs/ into a website (Astro Starlight)
└── .github/     # Workflows, issue and PR templates
```

## Contributing

Contributions of any size are welcome, from documentation to full features. Start with the [Contributing guide](CONTRIBUTING.md). For ideas and questions, open a [discussion](https://github.com/cckssr/NextLaBIS/discussions).

## About openBIS

[openBIS](https://openbis.ch/) is an open-source data management system for academic and industrial research. It offers structured data organisation, access control, and integration with scientific workflows. NextLaBIS aims to complement openBIS with a refreshed, intuitive frontend tailored for modern lab operations.

---

Thank you for your interest in NextLaBIS. Let’s build a flexible, researcher-friendly interface together!
