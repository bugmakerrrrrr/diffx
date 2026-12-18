import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePatchFiles } from '@pierre/diffs'
import type { ReviewComment } from '../src/types.js'
import { compareFiles, orderedComments } from '../src/ui/commentNavigation.js'

const [file] = parsePatchFiles(`diff --git a/dir/a b/dir/a
--- a/dir/a
+++ b/dir/a
@@ -11,4 +11,7 @@
-old first
-old second
+new first
+new second
+new third
+new fourth
+new fifth
 same
-before
+after
`)[0].files

function comment(id: string, side: ReviewComment['side'], lineNumber: number, filePath = file.name): ReviewComment {
  return { id, filePath, side, lineNumber, lineContent: '', body: id, status: 'open', createdAt: 1, replies: [] }
}

test('navigation follows the rendered file and row order, including deleted lines', () => {
  const files = [{ ...file, name: 'a' }, file].sort(compareFiles)
  const comments = [
    comment('other file', 'additions', 11, 'a'),
    comment('later deletion', 'deletions', 14),
    comment('insertion', 'additions', 15),
    comment('first', 'additions', 11),
    comment('second', 'deletions', 12),
    comment('filtered out', 'additions', 1, 'missing'),
  ]
  const order = (split: boolean) => orderedComments(files, comments, split).map(c => c.id)
  assert.deepEqual(order(true), ['first', 'second', 'insertion', 'later deletion', 'other file'])
  assert.deepEqual(order(false), ['second', 'first', 'insertion', 'later deletion', 'other file'])
})

test('two threads on one line keep their relative order after a reply', () => {
  const comments = [comment('one', 'additions', 11), comment('two', 'additions', 11)]
  comments[0].replies.push({ id: 'reply', author: 'ai', body: 'Reply', createdAt: 3 })
  assert.deepEqual(orderedComments([file], comments, true), comments)
})
