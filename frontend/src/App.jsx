import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const emptyForm = {
  title: '',
  category: '',
  priority: 'medium',
  dueDate: '',
  notes: '',
  pinned: false,
};

const sortOptions = {
  dueSoon: 'Due soon',
  newest: 'Newest first',
  oldest: 'Oldest first',
  priority: 'Priority',
  alphabetical: 'A to Z',
};

const priorityWeight = {
  high: 0,
  medium: 1,
  low: 2,
};

const formatDisplayDate = (value) => {
  if (!value) return 'No deadline';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No deadline';

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

const formatRelativeDue = (value) => {
  if (!value) return 'Anytime';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(value);
  due.setHours(0, 0, 0, 0);

  const difference = Math.round((due - today) / 86400000);

  if (difference < 0) return `${Math.abs(difference)} day${Math.abs(difference) === 1 ? '' : 's'} late`;
  if (difference === 0) return 'Today';
  if (difference === 1) return 'Tomorrow';
  return `In ${difference} days`;
};

const getDueState = (dueDate, completed) => {
  if (!dueDate) return 'none';
  if (completed) return 'done';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);

  const difference = Math.round((due - today) / 86400000);

  if (difference < 0) return 'overdue';
  if (difference === 0) return 'today';
  if (difference <= 3) return 'soon';
  return 'upcoming';
};

const getCompletionRate = (tasks) => {
  const visibleTasks = tasks.filter((task) => !task.archived);
  if (!visibleTasks.length) return 0;

  const completed = visibleTasks.filter((task) => task.completed).length;
  return Math.round((completed / visibleTasks.length) * 100);
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeView, setActiveView] = useState('all');
  const [sortBy, setSortBy] = useState('dueSoon');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [form, setForm] = useState(emptyForm);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchTasks = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/tasks?includeArchived=true`);
      if (!response.ok) {
        throw new Error('Failed to fetch tasks');
      }

      const data = await response.json();
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;

  const activeTasks = useMemo(() => tasks.filter((task) => !task.archived), [tasks]);
  const archivedTasks = useMemo(() => tasks.filter((task) => task.archived), [tasks]);

  const categories = Array.from(
    new Set(
      activeTasks
        .map((task) => task.category?.trim())
        .filter(Boolean),
    ),
  ).sort((left, right) => left.localeCompare(right));

  const completedCount = activeTasks.filter((task) => task.completed).length;
  const completionRate = getCompletionRate(tasks);
  const dueThisWeek = activeTasks.filter((task) => {
    if (task.completed || !task.dueDate) return false;

    const due = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAhead = new Date(today);
    weekAhead.setDate(today.getDate() + 7);

    return due >= today && due <= weekAhead;
  }).length;

  const recentCompleted = activeTasks
    .filter((task) => task.completed && task.completedAt)
    .sort((left, right) => new Date(right.completedAt) - new Date(left.completedAt))
    .slice(0, 3);

  const stats = {
    total: activeTasks.length,
    completed: completedCount,
    active: activeTasks.length - completedCount,
    overdue: activeTasks.filter((task) => getDueState(task.dueDate, task.completed) === 'overdue').length,
    highPriority: activeTasks.filter((task) => !task.completed && task.priority === 'high').length,
    pinned: activeTasks.filter((task) => task.pinned).length,
    archived: archivedTasks.length,
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredTasks = tasks
    .filter((task) => {
      if (activeView === 'archived') return task.archived;
      if (task.archived) return false;

      if (activeView === 'active') return !task.completed;
      if (activeView === 'completed') return task.completed;
      if (activeView === 'today') return getDueState(task.dueDate, task.completed) === 'today';
      if (activeView === 'overdue') return getDueState(task.dueDate, task.completed) === 'overdue';
      if (activeView === 'high') return !task.completed && task.priority === 'high';
      if (activeView === 'pinned') return task.pinned;
      return true;
    })
    .filter((task) => {
      if (categoryFilter === 'all' || task.archived) return true;
      return (task.category || 'General') === categoryFilter;
    })
    .filter((task) => {
      if (!query) return true;

      return [task.title, task.category, task.notes]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(query));
    })
    .sort((left, right) => {
      if (left.pinned !== right.pinned) {
        return left.pinned ? -1 : 1;
      }

      if (sortBy === 'newest') {
        return new Date(right.createdAt) - new Date(left.createdAt);
      }

      if (sortBy === 'oldest') {
        return new Date(left.createdAt) - new Date(right.createdAt);
      }

      if (sortBy === 'alphabetical') {
        return left.title.localeCompare(right.title);
      }

      if (sortBy === 'priority') {
        return priorityWeight[left.priority] - priorityWeight[right.priority];
      }

      const leftTime = left.dueDate ? new Date(left.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const rightTime = right.dueDate ? new Date(right.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return leftTime - rightTime;
    });

  const resetComposer = () => {
    setSelectedTaskId(null);
    setForm(emptyForm);
  };

  const startEditingTask = (task) => {
    setSelectedTaskId(task.id);
    setForm({
      title: task.title ?? '',
      category: task.category ?? '',
      priority: task.priority ?? 'medium',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      notes: task.notes ?? '',
      pinned: Boolean(task.pinned),
    });
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError('Please enter a task title.');
      return;
    }

    setIsSaving(true);
    setError('');

    const payload = {
      title: form.title.trim(),
      category: form.category.trim(),
      priority: form.priority,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : '',
      notes: form.notes.trim(),
      pinned: form.pinned,
    };

    const isEditing = selectedTaskId !== null;
    const url = isEditing ? `${API_URL}/tasks/${selectedTaskId}` : `${API_URL}/tasks`;
    const method = isEditing ? 'PATCH' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(isEditing ? 'Failed to update task' : 'Failed to create task');
      }

      const savedTask = await response.json();

      setTasks((current) => {
        if (isEditing) {
          return current.map((task) => (task.id === savedTask.id ? savedTask : task));
        }

        return [savedTask, ...current];
      });

      resetComposer();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateTask = async (id, patch, fallbackMessage) => {
    setError('');

    try {
      const response = await fetch(`${API_URL}/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });

      if (!response.ok) {
        throw new Error(fallbackMessage);
      }

      const updatedTask = await response.json();
      setTasks((current) => current.map((task) => (task.id === id ? updatedTask : task)));

      if (selectedTaskId === id) {
        startEditingTask(updatedTask);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleComplete = async (task) => {
    await updateTask(task.id, { completed: !task.completed }, 'Failed to update task status');
  };

  const handleDeleteTask = async (id) => {
    setError('');

    try {
      const response = await fetch(`${API_URL}/tasks/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete task');
      }

      setTasks((current) => current.filter((task) => task.id !== id));

      if (selectedTaskId === id) {
        resetComposer();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkUpdate = async (items, patchFactory, fallbackMessage) => {
    if (!items.length) return;

    setError('');

    try {
      const updatedTasks = await Promise.all(
        items.map(async (task) => {
          const response = await fetch(`${API_URL}/tasks/${task.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patchFactory(task)),
          });

          if (!response.ok) {
            throw new Error(fallbackMessage);
          }

          return response.json();
        }),
      );

      setTasks((current) =>
        current.map((task) => updatedTasks.find((updatedTask) => updatedTask.id === task.id) ?? task),
      );

      if (selectedTask && updatedTasks.some((task) => task.id === selectedTask.id)) {
        const nextSelectedTask = updatedTasks.find((task) => task.id === selectedTask.id);
        if (nextSelectedTask) {
          startEditingTask(nextSelectedTask);
        }
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleClearCompleted = async () => {
    await handleBulkUpdate(
      activeTasks.filter((task) => task.completed),
      () => ({ archived: true }),
      'Failed to archive completed tasks',
    );
  };

  const handleCompleteAllActive = async () => {
    await handleBulkUpdate(
      activeTasks.filter((task) => !task.completed),
      () => ({ completed: true }),
      'Failed to complete all active tasks',
    );
  };

  const handleRestoreArchived = async () => {
    await handleBulkUpdate(
      archivedTasks,
      () => ({ archived: false }),
      'Failed to restore archived tasks',
    );
  };

  const handleQuickPriorityChange = async (task, nextPriority) => {
    await updateTask(task.id, { priority: nextPriority }, 'Failed to update task priority');
  };

  const topCategories = categories
    .map((category) => ({
      category,
      count: activeTasks.filter((task) => task.category === category).length,
    }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 3);

  return (
    <div className="page-shell">
      <div className="app-shell">
        <section className="hero-panel">
          <div className="hero-copy">
            <span className="eyebrow">Smart workflow</span>
            <h1>Manage your day with a calmer, sharper task board.</h1>
            <p>
              Track priorities, deadlines, pinned work, and archived history in one place with a
              layout that stays easy to use on phone, tablet, and desktop.
            </p>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <span>Total tasks</span>
              <strong>{stats.total}</strong>
              <small>Everything active in your workspace</small>
            </article>
            <article className="stat-card">
              <span>Completion rate</span>
              <strong>{completionRate}%</strong>
              <small>{stats.completed} tasks already finished</small>
            </article>
            <article className="stat-card">
              <span>Pinned focus</span>
              <strong>{stats.pinned}</strong>
              <small>Tasks locked at the top of the board</small>
            </article>
            <article className="stat-card">
              <span>Due this week</span>
              <strong>{dueThisWeek}</strong>
              <small>Upcoming deadlines in the next 7 days</small>
            </article>
          </div>
        </section>

        <section className="workspace-grid">
          <aside className="composer-column">
            <section className="composer-card">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">Task editor</span>
                  <h2>{selectedTask ? 'Update task' : 'Create a new task'}</h2>
                </div>
                {selectedTask && (
                  <button type="button" className="ghost-button" onClick={resetComposer}>
                    New task
                  </button>
                )}
              </div>

              <form className="task-form" onSubmit={handleSubmit}>
                <label>
                  Task title
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleFormChange}
                    placeholder="Example: Prepare client presentation"
                  />
                </label>

                <div className="form-row">
                  <label>
                    Category
                    <input
                      name="category"
                      value={form.category}
                      onChange={handleFormChange}
                      placeholder="Work, Study, Personal..."
                      list="category-suggestions"
                    />
                  </label>

                  <label>
                    Priority
                    <select name="priority" value={form.priority} onChange={handleFormChange}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </label>
                </div>

                <label>
                  Due date
                  <input name="dueDate" type="date" value={form.dueDate} onChange={handleFormChange} />
                </label>

                <label>
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleFormChange}
                    rows="4"
                    placeholder="Add a short description, checklist reminder, or context..."
                  />
                </label>

                <label className="checkbox-field">
                  <input
                    name="pinned"
                    type="checkbox"
                    checked={form.pinned}
                    onChange={handleFormChange}
                  />
                  <span>Keep this task pinned at the top</span>
                </label>

                <div className="form-actions">
                  <button type="submit" className="primary-button" disabled={isSaving}>
                    {isSaving ? 'Saving...' : selectedTask ? 'Save changes' : 'Add task'}
                  </button>
                  <button type="button" className="ghost-button" onClick={handleClearCompleted}>
                    Archive completed
                  </button>
                </div>
              </form>

              <datalist id="category-suggestions">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </section>

            <section className="insights-card">
              <div className="section-heading compact">
                <div>
                  <span className="eyebrow">Insights</span>
                  <h2>Momentum</h2>
                </div>
              </div>

              <div className="progress-block">
                <div className="progress-label">
                  <span>Board progress</span>
                  <strong>{completionRate}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-bar" style={{ width: `${completionRate}%` }} />
                </div>
              </div>

              <div className="insight-list">
                <article className="insight-item">
                  <span>Overdue items</span>
                  <strong>{stats.overdue}</strong>
                </article>
                <article className="insight-item">
                  <span>Archived tasks</span>
                  <strong>{stats.archived}</strong>
                </article>
                <article className="insight-item">
                  <span>High priority</span>
                  <strong>{stats.highPriority}</strong>
                </article>
              </div>

              <div className="insight-section">
                <h3>Top categories</h3>
                {topCategories.length ? (
                  <div className="mini-list">
                    {topCategories.map((item) => (
                      <div key={item.category} className="mini-list-row">
                        <span>{item.category}</span>
                        <strong>{item.count}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted-copy">Create a few tasks to see category trends.</p>
                )}
              </div>

              <div className="insight-section">
                <h3>Recent wins</h3>
                {recentCompleted.length ? (
                  <div className="mini-list">
                    {recentCompleted.map((task) => (
                      <div key={task.id} className="mini-list-row">
                        <span>{task.title}</span>
                        <strong>{formatDisplayDate(task.completedAt)}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted-copy">Completed tasks will show up here.</p>
                )}
              </div>
            </section>
          </aside>

          <main className="board-card">
            <div className="section-heading board-heading">
              <div>
                <span className="eyebrow">Task board</span>
                <h2>Your focus list</h2>
              </div>
              <div className="toolbar">
                <input
                  className="search-input"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search tasks, notes, categories..."
                />
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="all">All categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  {Object.entries(sortOptions).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="filter-row">
              <button
                type="button"
                className={activeView === 'all' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('all')}
              >
                All
              </button>
              <button
                type="button"
                className={activeView === 'active' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('active')}
              >
                Active
              </button>
              <button
                type="button"
                className={activeView === 'completed' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('completed')}
              >
                Completed
              </button>
              <button
                type="button"
                className={activeView === 'today' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('today')}
              >
                Due today
              </button>
              <button
                type="button"
                className={activeView === 'overdue' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('overdue')}
              >
                Overdue
              </button>
              <button
                type="button"
                className={activeView === 'high' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('high')}
              >
                High priority
              </button>
              <button
                type="button"
                className={activeView === 'pinned' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('pinned')}
              >
                Pinned
              </button>
              <button
                type="button"
                className={activeView === 'archived' ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setActiveView('archived')}
              >
                Archived
              </button>
            </div>

            <div className="bulk-actions">
              <button type="button" className="ghost-button" onClick={handleCompleteAllActive}>
                Complete all active
              </button>
              <button type="button" className="ghost-button" onClick={handleClearCompleted}>
                Archive completed
              </button>
              <button type="button" className="ghost-button" onClick={handleRestoreArchived}>
                Restore archived
              </button>
            </div>

            {error ? (
              <div className="message-banner error-banner">
                <span>{error}</span>
                <button type="button" className="ghost-button" onClick={() => setError('')}>
                  Dismiss
                </button>
              </div>
            ) : null}

            {isLoading ? (
              <div className="empty-state">
                <h3>Loading tasks...</h3>
                <p>Your board is getting ready.</p>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <h3>No tasks found</h3>
                <p>Try another filter, restore archived work, or create a fresh task from the editor.</p>
              </div>
            ) : (
              <div className="task-list">
                {filteredTasks.map((task) => {
                  const dueState = getDueState(task.dueDate, task.completed);

                  return (
                    <article
                      key={task.id}
                      className={selectedTaskId === task.id ? 'task-card selected' : 'task-card'}
                    >
                      <div className="task-card-top">
                        <label className="checkbox-wrap">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => handleToggleComplete(task)}
                          />
                          <span />
                        </label>

                        <div className="task-main" onClick={() => startEditingTask(task)}>
                          <div className="task-title-row">
                            <h3 className={task.completed ? 'completed' : ''}>{task.title}</h3>
                            <div className="badge-cluster">
                              {task.pinned ? <span className="pin-badge">Pinned</span> : null}
                              <span className={`priority-badge ${task.priority}`}>{task.priority}</span>
                            </div>
                          </div>

                          <div className="meta-row">
                            <span>{task.category || 'General'}</span>
                            <span>{formatDisplayDate(task.dueDate)}</span>
                            <span>{formatRelativeDue(task.dueDate)}</span>
                            <span className={`due-indicator ${dueState}`}>{dueState}</span>
                          </div>

                          {task.notes ? <p>{task.notes}</p> : null}
                        </div>
                      </div>

                      <div className="task-actions">
                        <button type="button" className="small-button" onClick={() => startEditingTask(task)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="small-button"
                          onClick={() => updateTask(task.id, { pinned: !task.pinned }, 'Failed to update pin status')}
                        >
                          {task.pinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          className="small-button"
                          onClick={() =>
                            handleQuickPriorityChange(
                              task,
                              task.priority === 'high'
                                ? 'medium'
                                : task.priority === 'medium'
                                  ? 'low'
                                  : 'high',
                            )
                          }
                        >
                          Cycle priority
                        </button>
                        <button
                          type="button"
                          className="small-button"
                          onClick={() =>
                            updateTask(
                              task.id,
                              { archived: !task.archived },
                              task.archived ? 'Failed to restore task' : 'Failed to archive task',
                            )
                          }
                        >
                          {task.archived ? 'Restore' : 'Archive'}
                        </button>
                        <button type="button" className="small-button danger" onClick={() => handleDeleteTask(task.id)}>
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </main>
        </section>
      </div>
    </div>
  );
}

export default App;
