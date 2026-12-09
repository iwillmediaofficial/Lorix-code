import { defineConfig } from 'vitest/config';
import path from 'node:path';
export default defineConfig({
  // lib/seo.tsx holds JSX; tsconfig keeps it for Next, so tell the test transformer to compile it.
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
