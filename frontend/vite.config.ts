import { defineConfig } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { bundleAudit } from './scripts/bundle-audit.mjs';
import { localEvidence } from './scripts/local-evidence.mjs';
import { localKoios } from './scripts/local-koios.mjs';
import { localFinance } from './scripts/local-finance.mjs';

// Mesh SDK imports Node built-ins. Provide browser implementations in both
// dependency prebundling (dev) and Rollup (production); never stub crypto.
export default defineConfig({
  plugins: [nodePolyfills({
    globals: { Buffer: true, global: true, process: true },
    protocolImports: true,
  }), bundleAudit(), localEvidence(), localKoios(), localFinance()],
});
