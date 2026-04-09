import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../app.js';

const makeApp = () =>
  createApp({
    initialTasks: [
      {
        id: 1,
        title: 'Write API tests',
        completed: false,
        priority: 'high',
        category: 'Development',
        notes: 'Cover create, update, and delete flows.',
        dueDate: '',
        pinned: true,
        archived: false,
        completedAt: '',
        createdAt: '2026-04-09T00:00:00.000Z',
        updatedAt: '2026-04-09T00:00:00.000Z',
      },
      {
        id: 2,
        title: 'Old archived task',
        completed: true,
        priority: 'low',
        category: 'Archive',
        notes: '',
        dueDate: '',
        pinned: false,
        archived: true,
        completedAt: '2026-04-08T00:00:00.000Z',
        createdAt: '2026-04-08T00:00:00.000Z',
        updatedAt: '2026-04-08T00:00:00.000Z',
      },
    ],
  });

test('GET /tasks returns only active tasks by default', async () => {
  const response = await request(makeApp()).get('/tasks');

  assert.equal(response.status, 200);
  assert.equal(response.body.length, 1);
  assert.equal(response.body[0].title, 'Write API tests');
});

test('GET /tasks can include archived tasks', async () => {
  const response = await request(makeApp()).get('/tasks?includeArchived=true');

  assert.equal(response.status, 200);
  assert.equal(response.body.length, 2);
});

test('POST /tasks creates a task with rich fields', async () => {
  const response = await request(makeApp()).post('/tasks').send({
    title: 'Prepare Docker files',
    priority: 'medium',
    category: 'DevOps',
    notes: 'Need Dockerfiles and compose config.',
    dueDate: '2026-04-12T00:00:00.000Z',
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.title, 'Prepare Docker files');
  assert.equal(response.body.category, 'DevOps');
  assert.equal(response.body.priority, 'medium');
  assert.equal(response.body.completed, false);
  assert.equal(response.body.pinned, false);
  assert.equal(response.body.archived, false);
});

test('POST /tasks rejects invalid data', async () => {
  const response = await request(makeApp()).post('/tasks').send({
    title: '   ',
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Title is required');
});

test('PATCH /tasks/:id updates task fields', async () => {
  const response = await request(makeApp()).patch('/tasks/1').send({
    completed: true,
    priority: 'low',
    notes: 'Done and verified.',
    archived: true,
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.completed, true);
  assert.equal(response.body.priority, 'low');
  assert.equal(response.body.notes, 'Done and verified.');
  assert.equal(response.body.archived, true);
  assert.ok(response.body.completedAt);
});

test('DELETE /tasks/:id removes the task', async () => {
  const app = makeApp();
  const deleteResponse = await request(app).delete('/tasks/1');
  const listResponse = await request(app).get('/tasks');

  assert.equal(deleteResponse.status, 204);
  assert.equal(listResponse.body.length, 0);
});
