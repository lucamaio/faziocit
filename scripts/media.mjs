import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = new URL('../', import.meta.url);
const publicRoot = new URL('public/', repositoryRoot);
const titles = new Intl.Collator('it', { numeric: true, sensitivity: 'base' });
const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];
const projectDirectory = fileURLToPath(repositoryRoot);
const createdDates = new Map();

// La data di caricamento è la data del primo commit che introduce il file.
// In assenza di cronologia completa, non inventiamo una data.
function gitUploadedAt(path) {
  if (createdDates.has(path)) return createdDates.get(path);
  let uploadedAt = null;
  try {
    const value = execFileSync('git', [
      'log', '--diff-filter=A', '-1', '--format=%aI', '--', path
    ], { cwd: projectDirectory, encoding: 'utf8', timeout: 5000 }).trim();
    if (value && !Number.isNaN(Date.parse(value))) uploadedAt = new Date(value).toISOString();
  } catch (error) {
    console.warn('Cronologia Git non disponibile per:', path, error.message);
  }
  createdDates.set(path, uploadedAt);
  return uploadedAt;
}

async function mediaFiles(directory, extensions) {
  const files = await readdir(directory, { withFileTypes: true });
  return files
    .filter((file) => file.isFile() && !file.name.startsWith('.') && extensions.includes(extname(file.name).toLowerCase()))
    .map(({ name }) => name);
}

function item(name, folder, originalPath) {
  return {
    title: name.slice(0, -extname(name).length).replaceAll('_', ' ').trim() || name,
    file: `media/${folder}/${encodeURIComponent(name)}`,
    uploadedAt: gitUploadedAt(originalPath ?? `public/media/${folder}/${name}`),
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

const images = [...galleryFiles.map((name) => item(name, 'immagini')), ...imported.map((name) => item(name, importedFolder, name))];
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
const datedGallery = gallery.map((entry) => ({
  ...entry,
  uploadedAt: entry.uploadedAt ?? gitUploadedAt(`public/assets/gallery/${entry.id}.webp`),
}));
const snapshot = JSON.stringify({ archive, community, changes, gallery: datedGallery, imageChanges, media });
const revision = createHash('sha256').update(snapshot).digest('hex');
await writeFile(new URL(`data/live-${revision}.json`, publicRoot), snapshot + '\n');
await writeFile(new URL('data/revision.json', publicRoot), JSON.stringify({ revision }) + '\n');
console.log(`Catalogo media: ${images.length} nuove immagini e ${songs.length} canzoni.`);
