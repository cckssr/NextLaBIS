# NextLaBIS app

The Next.js application. Requires Node.js 26, the version CI uses.

```bash
npm install
npm run dev        # http://localhost:3000
npm run storybook  # http://localhost:6006
```

Without further settings the app shows mock data. To connect it to an openBIS server, set `OPENBIS_URL` in `.env.local`, see [Authentication](../docs/modules/auth.md).

All settings of an installation are environment variables, see [Configuration](../docs/modules/configuration.md).

- What each folder does: [Module map](../docs/modules/index.md)
- How to build a feature, and the checks before a PR: [Building a feature](../docs/workflows/development.md)
- Rules for the code: [Coding standards](../docs/coding-standards.md)
