import { defineConfig } from "steiger";
import fsd from "@feature-sliced/steiger-plugin";

// NOTE on the Pages layer rename (src/views instead of src/pages):
// Next.js 16 reserves `pages`/`src/pages` for the Pages Router (see PLAN.md,
// "FSD Pages layer -> src/views"), so this project's Pages layer lives in
// `src/views` instead. Steiger's layer detection is a fixed whitelist
// (@feature-sliced/filesystem's `layerSequence`) with no config knob to
// alias a folder name to "pages", so `src/views` is invisible to Steiger's
// structural rules (public-api, forbidden-imports, etc.) — it is neither
// linted nor flagged as a typo (its Levenshtein distance from "pages" is 4,
// above the rule's threshold of 3). Every other layer (widgets, features,
// entities, shared) is linted normally. `src/views` still follows the same
// public-API and import-direction conventions by hand.
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Shared has no slices, and its segments are grouped by technical
    // purpose (ui/button, ui/panel, ...) rather than business domain, so a
    // single barrel per segment is impractical — see the FSD skill's
    // "shared/ui exception" for per-component index files.
    files: ["./src/shared/**"],
    rules: {
      "fsd/public-api": "off",
    },
  },
]);
