import type { FileDiffMetadata } from '@pierre/diffs'
import type { ReviewComment } from '../types'

export function compareFiles(a: FileDiffMetadata, b: FileDiffMetadata) {
  const left = a.name.split('/')
  const right = b.name.split('/')
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const aIsDir = i < left.length - 1
    const bIsDir = i < right.length - 1
    if (aIsDir !== bIsDir) return aIsDir ? -1 : 1
    const cmp = left[i].localeCompare(right[i])
    if (cmp !== 0) return cmp
  }
  return left.length - right.length
}

// Old and new line numbers can differ considerably at the same visual row.
function commentRow(file: FileDiffMetadata, comment: ReviewComment, split: boolean) {
  const added = comment.side === 'additions'
  let row = 0
  let offset = comment.lineNumber - 1
  for (const hunk of file.hunks) {
    if (offset < hunk.collapsedBefore) break
    offset -= hunk.collapsedBefore
    row += hunk.collapsedBefore
    for (const part of hunk.hunkContent) {
      const count = part.type === 'context' ? part.lines : part[comment.side]
      if (offset < count) {
        const before = !split && added && part.type === 'change' ? part.deletions : 0
        return row + before + offset
      }
      offset -= count
      row += part.type === 'context' ? count
        : split ? Math.max(part.additions, part.deletions) : part.additions + part.deletions
    }
  }
  return row + offset
}

export function orderedComments(files: FileDiffMetadata[], comments: ReviewComment[], split: boolean) {
  const order = new Map(files.map((file, index) => [file.name, { file, index }]))
  return comments.flatMap((comment) => {
    const entry = order.get(comment.filePath)
    if (!entry) return []
    return [{ comment, index: entry.index, row: commentRow(entry.file, comment, split) }]
  }).sort((a, b) => a.index - b.index || a.row - b.row || b.comment.side.localeCompare(a.comment.side))
    .map(({ comment }) => comment)
}
