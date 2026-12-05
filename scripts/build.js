import { build } from 'esbuild';
import { copyFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isDev = process.argv.includes('--dev');
const outdir = join(__dirname, '..', 'dist');

async function buildApp() {
  // Ensure dist directory exists
  if (!existsSync(outdir)) {
    mkdirSync(outdir, { recursive: true });
  }

  // Copy static assets (data/, etc.)
  const dataSrc = join(__dirname, '..', 'data');
  const dataDest = join(outdir, 'data');
  if (existsSync(dataSrc)) {
    copyDir(dataSrc, dataDest);
  }

  const configSrc = join(__dirname, '..', '.env');
  const configDest = join(outdir, '.env');
  if (existsSync(configSrc)) {
    copyFileSync(configSrc, configDest);
  }

  await build({
    entryPoints: [join(__dirname, '..', 'src', 'index.js')],
    bundle: true,
    platform: 'node',
    target: 'node18',
    outdir,
    format: 'esm',
    external: [
      'discord.js',           // class-name mangling issue
      'distube',              // depends on discord.js internals
      '@distube/soundcloud',  // same
      '@distube/yt-dlp',      // shells out to binary
      'ffmpeg-static',        // binary
      'libsodium-wrappers',   // native
      'opusscript',           // WASM
      '@snazzah/davey-win32-x64-msvc', // native (transitive)
    ],
    mainFields: ['module', 'main'],
    sourcemap: isDev,
    sourcesContent: isDev,
    treeShaking: true,
    minify: !isDev,
    legalComments: 'none',
    logLevel: 'info',
    loader: {
      '.node': 'file',
    },
    define: {
      'process.env.NODE_ENV': isDev ? '"development"' : '"production"',
    },
  });

  console.log(`Build ${isDev ? 'development' : 'production'} complete!`);
}

function copyDir(src, dest) {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }
  for (const entry of readdirSync(src)) {
    const srcPath = join(src, entry);
    const destPath = join(dest, entry);
    const stat = statSync(srcPath);
    if (stat.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

buildApp().catch(() => process.exit(1));