/**
 * Stand der Website: Tag des letzten Commits (ehrlicher als der Tag des Builds). Für lastmod in der
 * Sitemap und dateModified im JSON-LD der Seiten. Ohne Git (z. B. in einem Archiv) der Tag des Builds.
 */
import { execSync } from 'node:child_process';

export const STAND = (() => {
  try {
    return execSync('git log -1 --format=%cs', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || new Date().toISOString().slice(0, 10);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
})();
