import { defineConfig } from "steiger";
import fsd from "@feature-sliced/steiger-plugin";

// NOTE on the Pages layer rename (src/views instead of src/pages):
// Next.js 16 reserves `pages`/`src/pages` for the Pages Router (see PLAN.md,
// "FSD Pages layer -> src/views"), so this project's Pages layer lives in
// `src/views` instead. Steiger's layer detection is a fixed whitelist
// (@feature-sliced/filesystem's `layerSequence`) with no config knob to
// alias a folder name to "pages", so `src/views` is invisible to Steiger:
// it is neither linted nor flagged as a typo (its Levenshtein distance from
// "pages" is 4, above the rule's threshold of 3). Every other layer is
// linted normally, and `src/views` follows the same public-API and
// import-direction conventions by hand.
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Disabled project-wide, not per-slice, and deliberately so.
    //
    // This rule counts inbound references to decide whether a slice earns
    // its own existence. Because `src/views` is invisible to Steiger (see
    // above), the top of every composition chain is missing from the graph:
    // widgets are only ever mounted from `src/views/chat`, so they always
    // report "no references", and anything they alone pull in undercounts
    // by one.
    //
    // Scoping the disable with `files` does not help — that filter removes
    // those files from the rule's *input* graph as well as its output, so
    // silencing it for `widgets/**` makes `entities/meeting` newly appear
    // unreferenced. A global "off" is the only setting that reports
    // consistently here.
    rules: {
      "fsd/insignificant-slice": "off",
    },
  },
]);
