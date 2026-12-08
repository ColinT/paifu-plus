import { cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const tileAssetSourceDirectory = join(
  repositoryRoot,
  'apps',
  'paifu-plus',
  'src',
  'assets',
  'tiles',
);
const tileAssetDestinationDirectory = join(
  repositoryRoot,
  'apps',
  'mahjong-web',
  'public',
  'tiles',
);

if (!existsSync(tileAssetSourceDirectory)) {
  console.error(`Tile asset source missing: ${tileAssetSourceDirectory}`);
  process.exit(1);
}

cpSync(tileAssetSourceDirectory, tileAssetDestinationDirectory, { recursive: true });
console.log(`Synced paifu tile SVGs to ${tileAssetDestinationDirectory}`);
