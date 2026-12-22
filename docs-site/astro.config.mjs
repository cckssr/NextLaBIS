import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import { defineConfig } from "astro/config";
import { remarkDocLinks } from "./plugins/remarkDocLinks.mjs";
import { sidebarSection } from "./plugins/sidebarSection.mjs";

const SITE = "https://cckssr.github.io";
const BASE = "/NextLaBIS";
const REPO = "https://github.com/cckssr/NextLaBIS";
const BRANCH = "develop";

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: "always",
  markdown: {
    processor: unified({
      remarkPlugins: [
        [remarkDocLinks, { base: BASE, repoUrl: REPO, branch: BRANCH }],
      ],
    }),
  },
  integrations: [
    mermaid({ autoTheme: true }),
    starlight({
      title: "NextLaBIS",
      description: "Developer documentation of the NextLaBIS web UI for openBIS",
      favicon: "/favicon.ico",
      social: [{ icon: "github", label: "GitHub", href: REPO }],
      editLink: { baseUrl: `${REPO}/edit/${BRANCH}/docs-site/` },
      sidebar: [
        { label: "Start", link: "/" },
        sidebarSection("Architecture", "architecture"),
        sidebarSection("Modules", "modules"),
        sidebarSection("Workflows", "workflows"),
        sidebarSection("Decisions", "decisions"),
        {
          label: "Reference",
          items: ["glossary", "coding-standards", "tech-stack", "ui-feature-list"],
        },
        {
          label: "Storybook",
          link: `${SITE}${BASE}/storybook/`,
          attrs: { target: "_blank" },
        },
      ],
    }),
  ],
});
