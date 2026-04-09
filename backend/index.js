import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, createSeedTasks } from './app.js';

const port = 3001;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const storagePath = path.join(currentDirectory, 'tasks.json');

const loadTasks = async () => {
  try {
    const file = await readFile(storagePath, 'utf8');
    return JSON.parse(file);
  } catch {
    const seedTasks = createSeedTasks();
    await writeFile(storagePath, JSON.stringify(seedTasks, null, 2));
    return seedTasks;
  }
};

const persistTasks = async (tasks) => {
  await writeFile(storagePath, JSON.stringify(tasks, null, 2));
};

const initialTasks = await loadTasks();
const app = createApp({ initialTasks, persist: persistTasks });

app.listen(port, () => {
  console.log(`Backend server listening at http://localhost:${port}`);
});
