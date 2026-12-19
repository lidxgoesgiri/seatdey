import { createCn } from "cn/config";

// The theme's own type, radius, shadow and easing utilities must merge with Tailwind's built-in groups:
// without this, cn("text-title text-fits") would drop text-title as if it were a colour.
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display-xl", "display", "title", "heading", "subheading", "lead"] }],
      rounded: [{ rounded: ["control", "inset", "card", "chip"] }],
      shadow: [{ shadow: ["popover"] }],
      ease: [{ ease: ["standard", "enter", "exit", "move"] }],
    },
  },
});
