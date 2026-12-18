import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { LocalCommentStore } from '../src/comments.js'
import { createApp } from '../src/server.js'

const original = {
  id: 'thread', filePath: 'example.ts', side: 'deletions', lineNumber: 2, lineContent: 'old',
  body: 'Why?', status: 'open', createdAt: 1, replies: [{ id: 'first', body: 'Context', createdAt: 2 }],
}

function json(body: object, method = 'POST') {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

test('a saved thread keeps its original replies, order and identity across restarts', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'diffx-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const file = join(dir, 'comments.json')
  writeFileSync(file, JSON.stringify([original]))
  const app = createApp('.', undefined, new LocalCommentStore(file))
  const path = '/api/comments/thread'
  assert.deepEqual(await (await app.request('/api/comments')).json(), [original])
  await app.request(path, json({ status: 'resolved' }, 'PUT'))
  const followUp = await app.request(path + '/replies', json({ body: 'More?', author: 'user' }))
  assert.equal((await followUp.json()).status, 'open')
  const response = await app.request(path + '/replies', json({ body: 'Details' }))
  const updated = await response.json()
  const [first, user, ai] = updated.replies
  assert.deepEqual(updated, { ...original, replies: [original.replies[0], user, ai] })
  assert.deepEqual([first.body, user.author, user.body, ai.author, ai.body], ['Context', 'user', 'More?', 'ai', 'Details'])
  assert.equal(new Set([first.id, user.id, ai.id]).size, 3)
  assert.deepEqual(await new LocalCommentStore(file).getAll(), [updated])
  await app.request(path, { method: 'DELETE' })
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), [])
})

test('new comments support multiple replies and reject invalid submissions', async () => {
  const app = createApp('.')
  const comment = await (await app.request('/api/comments', json(original))).json()
  const path = `/api/comments/${comment.id}/replies`
  assert.equal((await app.request(path, json({ body: '  ' }))).status, 400)
  assert.equal((await app.request(path, json({ body: 'x', author: 'other' }))).status, 400)
  assert.equal((await app.request('/api/comments/missing/replies', json({ body: 'x' }))).status, 404)
  for (const author of ['ai', 'user', 'ai', 'user']) {
    assert.equal((await app.request(path, json({ body: author, author }))).status, 200)
  }
  const [thread] = await (await app.request('/api/comments')).json()
  assert.deepEqual(thread.replies.map((r: { author: string }) => r.author), ['ai', 'user', 'ai', 'user'])
})

test('a failed save leaves the thread unchanged for a retry', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'diffx-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'review.json')
  writeFileSync(file, JSON.stringify([original]))
  const store = new LocalCommentStore(file)
  rmSync(dir, { recursive: true })
  const reply = { id: 'r', body: 'Retry', author: 'user' as const, createdAt: 3 }
  await assert.rejects(store.addReply('thread', reply), { code: 'ENOENT' })
  assert.deepEqual(await store.getAll(), [original])
  mkdirSync(dir)
  await store.addReply('thread', reply)
  assert.deepEqual((await new LocalCommentStore(file).getAll())[0].replies, [...original.replies, reply])
})
