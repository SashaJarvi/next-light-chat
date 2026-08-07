import "@testing-library/jest-dom";

// jsdom doesn't implement layout, so this is a no-op stand-in — only its
// presence matters, for components (like the chat feed) that call it. Guarded
// because some test files opt into the node environment (e.g. Route Handler
// tests), where `Element` doesn't exist at all.
if (typeof Element !== "undefined" && typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}
