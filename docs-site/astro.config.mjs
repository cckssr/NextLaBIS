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
const DIAGRAM_FONT = "system-ui, sans-serif";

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
    mermaid({
      autoTheme: true,
      enableLog: false,
      mermaidConfig: {
        // Colours are in diagrams.css, so they follow the light/dark switch.
        // Mermaid measures text with this font; diagrams.css must use the same.
        fontFamily: DIAGRAM_FONT,
        flowchart: { wrappingWidth: 240 },
        sequence: { mirrorActors: false, width: 130, actorMargin: 30 },
      },
    }),
    starlight({
      title: "NextLaBIS",
      description: "Developer documentation of the NextLaBIS web UI for openBIS",
      favicon: "/favicon.ico",
      customCss: ["./src/styles/diagrams.css"],
      social: [{ icon: "github", label: "GitHub", href: REPO }],
      editLink: { baseUrl: `${REPO}/edit/${BRANCH}/docs-site/` },
      sidebar: [
        { label: "Start", link: "/" },
        { label: "Planning", items: ["status", "epics", "ui-feature-list"] },
        sidebarSection("Operation", "operation"),
        sidebarSection("Architecture", "architecture"),
        sidebarSection("Modules", "modules"),
        sidebarSection("Workflows", "workflows"),
        sidebarSection("Decisions", "decisions"),
        {
          label: "Reference",
          items: ["glossary", "coding-standards", "tech-stack"],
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
