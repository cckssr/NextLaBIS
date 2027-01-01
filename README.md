# NextLaBIS

[![Release](https://img.shields.io/github/v/release/cckssr/NextLaBIS?include_prereleases)](https://github.com/cckssr/NextLaBIS/releases)
[![License](https://img.shields.io/github/license/cckssr/NextLaBIS)](LICENSE)

NextLaBIS is a modern web interface for [openBIS](https://openbis.ch/), the open-source electronic lab notebook and data management system for research labs.

It runs next to an existing openBIS server, for openBIS 7 and the newest release of 20.10. The official interfaces keep working, both show the same data, and nothing in openBIS has to be changed or migrated.

![The page of an object with its properties, and the navigation tree next to it](docs/images/screenshots/object-page.png)

## Features

- **Everything in one place:** spaces, projects, collections, and objects in a navigation tree, pages for each of them and for datasets, and tabs for several open pages.
- **Forms that fit the data:** a field for every data type of openBIS, including links to other objects, rich text, and lists of values. Changes that are not saved stay in the browser.
- **Create and organise:** create and duplicate objects, connect parents and children, and tag, comment, move, freeze, and delete.
- **Search:** a quick search in the header, filters, and an advanced search with nested conditions, also about parents and children.
- **Files:** list and download the files of datasets, and in openBIS 7 also those of objects and collections.
- **History:** every change of an entity, its state at an earlier time, and a way back to an old value.
- **Your look:** colours, fonts, and logo of your institution, in a [folder](docs/modules/branding.md) that an upgrade does not touch.
- **Everywhere:** on phones and large screens, and with the keyboard.

What is missing is listed in the [project status](docs/status.md#known-gaps).

![The dashboard with the spaces and the pages opened last](docs/images/screenshots/dashboard.png)

![Editing an object](docs/images/screenshots/edit-object.png)

![The advanced search for objects that contain QD in any field](docs/images/screenshots/advanced-search.png)

_The screenshots show made-up data._

## Installation

NextLaBIS is installed on a server, as a container or from an archive that only needs Node.js. It has no database and stores no files. Users sign in with the user name and password of their openBIS account and have the same rights as in openBIS.

1. Download the files of a [release](https://github.com/cckssr/NextLaBIS/releases).
2. Set the address of the openBIS server.
3. Start NextLaBIS, and put it behind a web server with https.

The [installation guide](docs/operation/installation.md) describes each step, all settings, and upgrades.

## Try it without openBIS

With Node.js 26, the development server shows made-up data:

```bash
git clone https://github.com/cckssr/NextLaBIS.git
cd NextLaBIS/nextapp
npm install
npm run dev
```

It runs at <http://localhost:3000>. The components are also in the [published Storybook](https://cckssr.github.io/NextLaBIS/storybook/).

## Documentation

Published at <https://cckssr.github.io/NextLaBIS/>, with the source in [`docs/`](docs/index.md):

- [Installation](docs/operation/installation.md): run it on a server, connect it to openBIS, upgrade it
- [Project status](docs/status.md): current phase, state of each area, known gaps
- [Architecture](docs/architecture/overview.md): layers, data flow, property system
- [Modules](docs/modules/index.md): what each folder does
- [Workflows](docs/workflows/development.md): building a feature, Git, CI, documentation
- [Decisions](docs/decisions/index.md): what was decided and why
- [Glossary](docs/glossary.md): openBIS and project terms

## Contributing

Contributions of any size are welcome, from documentation to full features. The [contributing guide](CONTRIBUTING.md) shows how to start, and [discussions](https://github.com/cckssr/NextLaBIS/discussions) are open for ideas and questions.

NextLaBIS is built together with the community. The goal is an interface that can be proposed to the official openBIS development team. It is an independent project, not a product of the openBIS team.

## License

[MIT](LICENSE)
