import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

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

await writeFile(new URL('data/media.json', publicRoot), `${JSON.stringify({ images, songs }, null, 2)}\n`);
console.log(`Catalogo media: ${images.length} nuove immagini e ${songs.length} canzoni.`);
