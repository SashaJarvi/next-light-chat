import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  // Load next.config.ts and .env files into the test environment.
  dir: "./",
});

// Custom config passed to Jest, merged with next/jest's Next.js-aware defaults
// (SWC transform, CSS/image/font mocks, .env loading).
const config: Config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  // next/jest resolves the `@/*` alias for statically-compiled imports via
  // SWC, but jest.mock("@/...") passes the raw string straight to Jest's
  // resolver, bypassing that. This mapping covers that case too.
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "app/**/*.{ts,tsx}",
    "!**/*.d.ts",
    "!**/index.ts",
    "!app/layout.tsx",
    "!**/*.test.{ts,tsx}",
  ],
  coverageThreshold: {
    global: {
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    },
  },
};

// createJestConfig is exported this way so next/jest can load the (async)
// Next.js config before Jest runs.
export default createJestConfig(config);
