/**
 * Shared by the launcher and the e2e server: rebuild only when a source file is
 * newer than the last build in `distDir`.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const SOURCE_ROOTS = ['app', 'components', 'lib', 'server', 'styles', 'prisma/schema.prisma', 'next.config.ts', 'package.json', 'proxy.ts', 'tsconfig.json'];

/** Newest modification time of any source file that affects the build. */
export function newestSourceMtime(root) {
  let newest = 0;
  const walk = (p) => {
    if (!existsSync(p)) return;
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const entry of readdirSync(p)) walk(path.join(p, entry));
    } else {
      newest = Math.max(newest, st.mtimeMs);
    }
  };
  SOURCE_ROOTS.forEach((r) => walk(path.join(root, r)));
  return newest;
}

export function needsBuild(root, distDir = '.next') {
  const buildId = path.join(root, distDir, 'BUILD_ID');
  if (!existsSync(buildId)) return true;
  return newestSourceMtime(root) > statSync(buildId).mtimeMs;
}
