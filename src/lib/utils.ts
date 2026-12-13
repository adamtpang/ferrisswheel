import { createCn } from "cn/config";

// Teach class merging about the design tokens in globals.css, so a size like
// text-display overrides a component's default text-sm instead of losing to it.
const colors = ["paper-1", "paper-2", "paper-3", "paper-4", "ink-1", "ink-2", "ink-3", "ink-4", "ink-subtle", "ink-line", "blue", "sky", "gold"];

export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["caption", "meta", "body", "lead", "title", "section", "display", "figure"] }],
      leading: [{ leading: ["tiny", "small", "medium", "large"] }],
      tracking: [{ tracking: ["label"] }],
      rounded: [{ rounded: ["tiny", "small", "medium", "large"] }],
      "text-color": [{ text: colors }],
      "bg-color": [{ bg: colors }],
      "border-color": [{ border: colors }],
      "text-decoration-color": [{ decoration: colors }],
    },
  },
});
