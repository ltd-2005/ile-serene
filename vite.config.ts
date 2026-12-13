import { defineConfig, type Plugin } from 'vite';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Inlines <!-- @include name --> with src/partials/name.html at build and dev time,
// so every section ships as static HTML (readable without JavaScript, good for SEO).
function partials(): Plugin {
  const dir = resolve(__dirname, 'src/partials');
  const expand = (html: string, depth = 0): string =>
    depth > 4 ? html : html.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, name) =>
      expand(readFileSync(resolve(dir, `${name}.html`), 'utf8'), depth + 1));
  return {
    name: 'partials',
    transformIndexHtml: { order: 'pre', handler: (html) => expand(html) },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(dir)) server.ws.send({ type: 'full-reload' });
    },
  };
}

// Exposes the list of files in public/media as `virtual:media`, so the page only asks
// for photos and films that exist. Drop a file in with the right name and it appears.
function mediaList(): Plugin {
  const id = 'virtual:media';
  const dir = resolve(__dirname, 'public/media');
  return {
    name: 'media-list',
    resolveId: (s) => (s === id ? '\0' + id : null),
    load(s) {
      if (s !== '\0' + id) return null;
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => !f.startsWith('.') && !f.endsWith('.md')) : [];
      // names and byte sizes: a photo replaced under the same name changes it, so the photo cache (public/sw.js) renews
      const hash = createHash('sha1').update(files.map((f) => `${f}:${statSync(resolve(dir, f)).size}`).join('|')).digest('hex').slice(0, 10);
      return `export default ${JSON.stringify(files)};\nexport const hash = ${JSON.stringify(hash)};`;
    },
    configureServer(server) {
      server.watcher.add(dir);
      const bust = (f: string) => {
        if (!f.startsWith(dir)) return;
        const m = server.moduleGraph.getModuleById('\0' + id);
        if (m) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', bust); server.watcher.on('unlink', bust);
    },
  };
}

// BASE lets the same build serve from a subfolder, e.g. GitHub Pages at /ile-serene/.
export default defineConfig({
  base: process.env.BASE || '/',
  plugins: [partials(), mediaList()],
  build: { target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 0 },
});
