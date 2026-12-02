import { readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const publicRoot = new URL('../public/', import.meta.url);
const titles = new Intl.Collator('it', { numeric: true, sensitivity: 'base' });

async function catalog(folder, extensions) {
  const directory = new URL(`media/${folder}/`, publicRoot);
  const files = await readdir(directory, { withFileTypes: true });
  return files
    .filter((file) => file.isFile() && !file.name.startsWith('.') && extensions.includes(extname(file.name).toLowerCase()))
    .map(({ name }) => ({
      title: name.slice(0, -extname(name).length).replaceAll('_', ' ').trim() || name,
      file: `media/${folder}/${encodeURIComponent(name)}`,
    }))
    .sort((a, b) => titles.compare(a.title, b.title) || a.file.localeCompare(b.file));
}

const [images, songs] = await Promise.all([
  catalog('immagini', ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']),
  catalog('canzoni', ['.mp3', '.m4a', '.ogg', '.wav', '.flac']),
]);

await writeFile(new URL('data/media.json', publicRoot), `${JSON.stringify({ images, songs }, null, 2)}\n`);
console.log(`Catalogo media: ${images.length} nuove immagini e ${songs.length} canzoni.`);
