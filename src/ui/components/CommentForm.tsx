import { useState, useRef, useEffect } from 'react'

interface CommentFormProps {
  onSubmit: (body: string) => void
  onCancel: () => void
  reply?: boolean
  pending?: boolean
  failed?: boolean
}

export function CommentForm({ onSubmit, onCancel, reply, pending, failed }: CommentFormProps) {
  const [body, setBody] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const handleSubmit = () => {
    const trimmed = body.trim()
    if (trimmed && !pending) {
      onSubmit(trimmed)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleSubmit()
    }
    if (e.key === 'Escape' && !pending) {
      onCancel()
    }
  }

  return (
    <div className="comment-form">
      <textarea
        ref={textareaRef}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={handleKeyDown}
        readOnly={pending}
        placeholder={reply ? 'Write a reply...' : 'Leave a review comment...'}
        rows={3}
      />
      {failed && <div className="comment-form-error" role="alert">Could not send reply. Please try again.</div>}
      <div className="comment-form-actions">
        <button className="btn btn-secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={pending || !body.trim()}>
          {reply ? 'Reply' : 'Comment'}
        </button>
      </div>
    </div>
  )
}
