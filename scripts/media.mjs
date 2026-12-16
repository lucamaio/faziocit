import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { createHash } from 'node:crypto';

const repositoryRoot = new URL('../', import.meta.url);
const publicRoot = new URL('public/', repositoryRoot);
const titles = new Intl.Collator('it', { numeric: true, sensitivity: 'base' });
const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];

async function mediaFiles(directory, extensions) {
  const files = await readdir(directory, { withFileTypes: true });
  return files
    .filter((file) => file.isFile() && !file.name.startsWith('.') && extensions.includes(extname(file.name).toLowerCase()))
    .map(({ name }) => name);
}

function item(name, folder) {
  return {
    title: name.slice(0, -extname(name).length).replaceAll('_', ' ').trim() || name,
    file: `media/${folder}/${encodeURIComponent(name)}`,
  };
}

const [galleryFiles, rootFiles, songFiles] = await Promise.all([
  mediaFiles(new URL('media/immagini/', publicRoot), imageExtensions),
  mediaFiles(repositoryRoot, imageExtensions),
  mediaFiles(new URL('media/canzoni/', publicRoot), ['.mp3', '.m4a', '.ogg', '.wav', '.flac']),
]);

// GitHub can place files from its generic upload form at the repository root.
const galleryNames = new Set(galleryFiles);
const imported = rootFiles.filter((name) => !galleryNames.has(name));
const importedFolder = 'immagini-github';
if (imported.length) {
  await mkdir(new URL(`media/${importedFolder}/`, publicRoot), { recursive: true });
  await Promise.all(imported.map((name) => copyFile(
    new URL(encodeURIComponent(name), repositoryRoot),
    new URL(item(name, importedFolder).file, publicRoot),
  )));
}

const images = [...galleryFiles.map((name) => item(name, 'immagini')), ...imported.map((name) => item(name, importedFolder))];
const songs = songFiles.map((name) => item(name, 'canzoni'));
for (const collection of [images, songs]) {
  collection.sort((a, b) => titles.compare(a.title, b.title) || a.file.localeCompare(b.file));
}

const media = { images, songs };
await writeFile(new URL('data/media.json', publicRoot), `${JSON.stringify(media, null, 2)}\n`);

// A content-addressed, complete snapshot prevents mixing different deployments.
// The tiny revision marker is polled; the larger payload is downloaded only on change.
const readData = async (name) => JSON.parse(await readFile(new URL(`data/${name}.json`, publicRoot), 'utf8'));
const [archive, community, changes, gallery, imageChanges] = await Promise.all(
  ['archive', 'community', 'changes', 'gallery', 'image-changes'].map(readData)
);
const snapshot = JSON.stringify({ archive, community, changes, gallery, imageChanges, media });
const revision = createHash('sha256').update(snapshot).digest('hex');
await writeFile(new URL(`data/live-${revision}.json`, publicRoot), snapshot + '\n');
await writeFile(new URL('data/revision.json', publicRoot), JSON.stringify({ revision }) + '\n');
console.log(`Catalogo media: ${images.length} nuove immagini e ${songs.length} canzoni.`);
