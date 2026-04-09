import express from 'express';
import cors from 'cors';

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

export const createSeedTasks = () => {
  const timestamp = new Date().toISOString();

  return [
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
      createdAt: timestamp,
      updatedAt: timestamp,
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
      completedAt: timestamp,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
};

export const createApp = ({ initialTasks = createSeedTasks(), persist = async () => {} } = {}) => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  let tasks = initialTasks.map((task) => ({
    pinned: false,
    archived: false,
    completedAt: '',
    updatedAt: task.createdAt ?? new Date().toISOString(),
    ...task,
  }));
  let nextId = tasks.reduce((maxId, task) => Math.max(maxId, task.id), 0) + 1;

  const saveTasks = async () => {
    await persist(tasks);
  };

  app.get('/tasks', (req, res) => {
    const includeArchived = req.query.includeArchived === 'true';
    res.json(includeArchived ? tasks : tasks.filter((task) => !task.archived));
  });

  app.post('/tasks', async (req, res) => {
    const { data, error } = normalizeTaskInput(req.body);

    if (error) {
      return res.status(400).json({ error });
    }

    const timestamp = new Date().toISOString();
    const newTask = {
      id: nextId++,
      ...data,
      completed: data.completed ?? false,
      completedAt: data.completed ? timestamp : '',
      createdAt: timestamp,
      updatedAt: timestamp,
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

    const nextCompleted = data.completed ?? task.completed;
    const nextCompletedAt =
      data.completed === undefined
        ? task.completedAt
        : nextCompleted
          ? task.completedAt || new Date().toISOString()
          : '';

    Object.assign(task, data, {
      completed: nextCompleted,
      completedAt: nextCompletedAt,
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

  return app;
};
