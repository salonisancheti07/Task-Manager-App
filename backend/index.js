import express from 'express';
import cors from 'cors';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const port = 3001;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tasksFilePath = path.join(__dirname, 'tasks.json');

app.use(cors());
app.use(express.json());

const createSeedTasks = () => [
  {
    id: 1,
    title: 'Plan weekly goals',
    completed: false,
    priority: 'high',
    category: 'Planning',
    notes: 'Break goals into smaller daily tasks before Friday.',
    dueDate: new Date(Date.now() + 86400000).toISOString(),
    pinned: true,
    archived: false,
    completedAt: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: 'Finish UI review',
    completed: true,
    priority: 'medium',
    category: 'Work',
    notes: 'Share final notes with the team after lunch.',
    dueDate: '',
    pinned: false,
    archived: false,
    completedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const loadTasks = async () => {
  try {
    const fileContents = await fs.readFile(tasksFilePath, 'utf8');
    const parsedTasks = JSON.parse(fileContents);

    if (!Array.isArray(parsedTasks)) {
      throw new Error('Task storage must contain an array');
    }

    return parsedTasks.map((task) => ({
      id: task.id,
      title: task.title,
      completed: Boolean(task.completed),
      priority: task.priority ?? 'medium',
      category: task.category ?? 'General',
      notes: task.notes ?? '',
      dueDate: task.dueDate ?? '',
      pinned: Boolean(task.pinned),
      archived: Boolean(task.archived),
      completedAt: task.completedAt ?? '',
      createdAt: task.createdAt ?? new Date().toISOString(),
      updatedAt: task.updatedAt ?? task.createdAt ?? new Date().toISOString(),
    }));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Failed to read tasks from disk:', error);
    }

    const seedTasks = createSeedTasks();
    await fs.writeFile(tasksFilePath, JSON.stringify(seedTasks, null, 2));
    return seedTasks;
  }
};

const saveTasks = async () => {
  await fs.writeFile(tasksFilePath, JSON.stringify(tasks, null, 2));
};

const normalizeTaskInput = (payload = {}, { partial = false } = {}) => {
  const normalized = {};

  if ('title' in payload || !partial) {
    if (typeof payload.title !== 'string' || !payload.title.trim()) {
      return { error: 'Title is required' };
    }
    normalized.title = payload.title.trim();
  }

  if ('completed' in payload) {
    if (typeof payload.completed !== 'boolean') {
      return { error: 'Completed must be a boolean' };
    }
    normalized.completed = payload.completed;
    normalized.completedAt = payload.completed ? new Date().toISOString() : '';
  }

  if ('priority' in payload || !partial) {
    const priority = payload.priority ?? 'medium';
    const validPriorities = ['low', 'medium', 'high'];
    if (!validPriorities.includes(priority)) {
      return { error: 'Priority must be low, medium, or high' };
    }
    normalized.priority = priority;
  }

  if ('category' in payload || !partial) {
    const category = typeof payload.category === 'string' ? payload.category.trim() : '';
    normalized.category = category || 'General';
  }

  if ('notes' in payload || !partial) {
    if (payload.notes !== undefined && typeof payload.notes !== 'string') {
      return { error: 'Notes must be a string' };
    }
    normalized.notes = (payload.notes ?? '').trim();
  }

  if ('dueDate' in payload || !partial) {
    const dueDate = payload.dueDate ?? '';
    if (dueDate !== '' && (typeof dueDate !== 'string' || Number.isNaN(Date.parse(dueDate)))) {
      return { error: 'Due date must be a valid date string or empty' };
    }
    normalized.dueDate = dueDate;
  }

  if ('pinned' in payload || !partial) {
    const pinned = payload.pinned ?? false;
    if (typeof pinned !== 'boolean') {
      return { error: 'Pinned must be a boolean' };
    }
    normalized.pinned = pinned;
  }

  if ('archived' in payload || !partial) {
    const archived = payload.archived ?? false;
    if (typeof archived !== 'boolean') {
      return { error: 'Archived must be a boolean' };
    }
    normalized.archived = archived;
  }

  return { data: normalized };
};

let tasks = await loadTasks();
let nextId = tasks.reduce((highestId, task) => Math.max(highestId, task.id), 0) + 1;

app.get('/tasks', (req, res) => {
  const includeArchived = req.query.includeArchived === 'true';
  res.json(includeArchived ? tasks : tasks.filter((task) => !task.archived));
});

app.get('/tasks/summary', (req, res) => {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed && !task.archived).length;
  const archived = tasks.filter((task) => task.archived).length;
  const pinned = tasks.filter((task) => task.pinned && !task.archived).length;
  const dueThisWeek = tasks.filter((task) => {
    if (!task.dueDate || task.archived || task.completed) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysFromNow = new Date(today);
    sevenDaysFromNow.setDate(today.getDate() + 7);

    const dueDate = new Date(task.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    return dueDate >= today && dueDate <= sevenDaysFromNow;
  }).length;

  res.json({ total, completed, archived, pinned, dueThisWeek });
});

app.post('/tasks', async (req, res) => {
  const { data, error } = normalizeTaskInput(req.body);

  if (error) {
    return res.status(400).json({ error });
  }

  const newTask = {
    id: nextId++,
    ...data,
    completed: data.completed ?? false,
    completedAt: data.completedAt ?? '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  tasks.push(newTask);
  await saveTasks();
  return res.status(201).json(newTask);
});

app.patch('/tasks/:id', async (req, res) => {
  const taskId = Number.parseInt(req.params.id, 10);
  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const { data, error } = normalizeTaskInput(req.body, { partial: true });

  if (error) {
    return res.status(400).json({ error });
  }

  Object.assign(task, data, {
    updatedAt: new Date().toISOString(),
  });
  await saveTasks();
  return res.json(task);
});

app.delete('/tasks/:id', async (req, res) => {
  const taskId = Number.parseInt(req.params.id, 10);
  const taskIndex = tasks.findIndex((task) => task.id === taskId);

  if (taskIndex === -1) {
    return res.status(404).json({ error: 'Task not found' });
  }

  tasks.splice(taskIndex, 1);
  await saveTasks();
  return res.status(204).send();
});

app.listen(port, () => {
  console.log(`Backend server listening at http://localhost:${port}`);
});
