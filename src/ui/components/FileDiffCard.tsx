import { useCallback, useLayoutEffect, useRef, useState, memo } from 'react'
import { VirtualizedFileDiff, type FileDiffOptions, type DiffLineAnnotation, type FileDiffMetadata, type AnnotationSide } from '@pierre/diffs'
import { FileDiff } from '@pierre/diffs/react'
import type { ReviewComment } from '../../types'
import { CommentForm } from './CommentForm'
import { CommentBubble } from './CommentBubble'

interface PendingComment {
  side: AnnotationSide
  lineNumber: number
}

type Annotation = ReviewComment | { _pending: true }

interface FileDiffCardProps {
  id?: string
  fileDiff: FileDiffMetadata
  filePath: string
  annotations: DiffLineAnnotation<ReviewComment>[]
  jump?: { id: string }
  diffStyle: 'split' | 'unified'
  tabSize: number
  softWrap: boolean
  viewed: boolean
  onViewedChange: (filePath: string, viewed: boolean) => void
  onAddComment: (filePath: string, side: AnnotationSide, lineNumber: number, lineContent: string, body: string) => void
  onDeleteComment: (id: string) => void
}

export const FileDiffCard = memo(function FileDiffCard({
  id,
  fileDiff,
  filePath,
  annotations,
  jump,
  diffStyle,
  tabSize,
  softWrap,
  viewed,
  onViewedChange,
  onAddComment,
  onDeleteComment,
}: FileDiffCardProps) {
  const [pending, setPending] = useState<PendingComment | null>(null)
  const collapsed = viewed && !jump
  const instance = useRef<VirtualizedFileDiff<Annotation> | null>(null)
  const onPostRender = useCallback<NonNullable<FileDiffOptions<Annotation>['onPostRender']>>((_, diff) => {
    if (diff instanceof VirtualizedFileDiff) instance.current = diff
  }, [])

  const getLineContent = (side: AnnotationSide, lineNumber: number): string => {
    const lines = side === 'additions' ? fileDiff.additionLines : fileDiff.deletionLines
    // Full (non-partial) diffs carry the entire file, so any line — including
    // expanded context outside hunks — can be addressed directly.
    if (!fileDiff.isPartial) {
      return lines[lineNumber - 1] ?? ''
    }
    const startKey = side === 'additions' ? 'additionStart' : 'deletionStart'
    const countKey = side === 'additions' ? 'additionCount' : 'deletionCount'
    const indexKey = side === 'additions' ? 'additionLineIndex' : 'deletionLineIndex'
    for (const hunk of fileDiff.hunks) {
      const start = hunk[startKey]
      const count = hunk[countKey]
      if (lineNumber >= start && lineNumber < start + count) {
        const index = hunk[indexKey] + (lineNumber - start)
        return lines[index] ?? ''
      }
    }
    return ''
  }

  const allAnnotations: DiffLineAnnotation<Annotation>[] = pending
    ? [...annotations, { ...pending, metadata: { _pending: true } }]
    : annotations

  // A comment created in manually expanded context must remain visible after reload.
  const expandUnchanged = !fileDiff.isPartial && annotations.some(({ side, lineNumber }) =>
    !fileDiff.hunks.some((h) => side === 'additions'
      ? lineNumber >= h.additionStart && lineNumber < h.additionStart + h.additionCount
      : lineNumber >= h.deletionStart && lineNumber < h.deletionStart + h.deletionCount),
  )

  // The virtualizer renders a placeholder off screen and skips its normal annotation update.
  useLayoutEffect(() => {
    if (!collapsed) instance.current?.setLineAnnotations(allAnnotations)
  }, [allAnnotations, collapsed])

  const target = jump && annotations.find((a) => a.metadata.id === jump.id)
  useLayoutEffect(() => {
    if (!jump || !target) return
    const bubble = document.getElementById(`comment-${jump.id}`)
    const file = bubble?.closest('.file-diff-card')
    const scroll = file?.closest('.main-scroll')
    if (!bubble || !file || !scroll) return

    // On reload the cards can still have zero height. Seek once the virtual
    // file has a layout, then align the actual bubble when its row mounts.
    const observer = new ResizeObserver(() => {
      if (bubble.getClientRects().length) {
        observer.disconnect()
        bubble.scrollIntoView({ block: 'start' })
        return
      }
      const row = instance.current?.getLinePosition(target.lineNumber, target.side)
      const bounds = file.getBoundingClientRect()
      if (row && row.top < bounds.height) {
        scroll.scrollBy(0, bounds.top - scroll.getBoundingClientRect().top + row.top - 80)
      }
    })
    observer.observe(file)
    observer.observe(bubble)
    return () => observer.disconnect()
  }, [jump, target?.lineNumber, target?.side, diffStyle])

  return (
    <div className={`file-diff-card ${collapsed ? 'file-diff-viewed' : ''}`} id={id}>
      {collapsed ? (
        <div className="file-diff-viewed-header">
          <span className="file-diff-viewed-name">{filePath}</span>
          <label className="viewed-label viewed-checked" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={viewed}
              onChange={(e) => onViewedChange(filePath, e.target.checked)}
            />
            Viewed
          </label>
        </div>
      ) : (
        <>
          <FileDiff<Annotation>
            fileDiff={fileDiff}
            options={{
              diffStyle,
              onPostRender,
              expandUnchanged,
              stickyHeader: true,
              expansionLineCount: 20,
              enableGutterUtility: true,
              theme: { dark: 'github-dark', light: 'github-light' },
              themeType: 'system',
              overflow: softWrap ? 'wrap' : 'scroll',
              unsafeCSS: `:host { --diffs-tab-size: ${tabSize}; }`,
            }}
            lineAnnotations={allAnnotations}
            renderHeaderMetadata={() => (
              <label className="viewed-label" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={viewed}
                  onChange={(e) => onViewedChange(filePath, e.target.checked)}
                />
                Viewed
              </label>
            )}
            renderAnnotation={(annotation) => {
              if ('_pending' in annotation.metadata) {
                return (
                  <CommentForm
                    onSubmit={(body) => {
                      const lineContent = getLineContent(pending!.side, pending!.lineNumber)
                      onAddComment(filePath, pending!.side, pending!.lineNumber, lineContent, body)
                      setPending(null)
                    }}
                    onCancel={() => setPending(null)}
                  />
                )
              }
              return (
                <CommentBubble
                  key={annotation.metadata.id}
                  comment={annotation.metadata}
                  active={annotation.metadata.id === jump?.id}
                  onDelete={onDeleteComment}
                />
              )
            }}
            renderGutterUtility={(getHoveredLine) => (
              <button
                className="gutter-add-btn"
                onClick={() => {
                  const line = getHoveredLine()
                  if (line) {
                    setPending({ side: line.side, lineNumber: line.lineNumber })
                  }
                }}
              >
                +
              </button>
            )}
          />
        </>
      )}
    </div>
  )
})
