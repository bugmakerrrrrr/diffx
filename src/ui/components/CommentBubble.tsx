import { useState, useEffect } from 'react'
import { UserCircle, CheckCircle2, Bot, Reply } from 'lucide-react'
import type { ReviewComment } from '../../types'
import { useReply } from '../hooks/useComments'
import { timeAgo } from '../utils'
import { CommentForm } from './CommentForm'

interface CommentBubbleProps {
  comment: ReviewComment
  active: boolean
  onDelete: (id: string) => void
}

function ReplyForm({ id, onClose }: { id: string; onClose: () => void }) {
  const reply = useReply(id)
  return (
    <CommentForm
      reply
      pending={reply.isPending}
      failed={reply.isError}
      onSubmit={(body) => reply.mutate(body, { onSuccess: onClose })}
      onCancel={onClose}
    />
  )
}

function Author({ user }: { user: boolean }) {
  const Icon = user ? UserCircle : Bot
  return (
    <span className={user ? 'comment-author' : 'comment-author comment-ai'}>
      <Icon size={16} />
      {user ? 'You' : 'AI'}
    </span>
  )
}

export function CommentBubble({ comment, active, onDelete }: CommentBubbleProps) {
  const [, setTick] = useState(0)
  const [replying, setReplying] = useState(false)
  const isResolved = comment.status === 'resolved'

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className={`comment-bubble ${isResolved ? 'comment-resolved' : ''}`} id={`comment-${comment.id}`} aria-current={active}>
      <div className="comment-bubble-header">
        <Author user />
        <span className="comment-bubble-time">{timeAgo(comment.createdAt)}</span>
        {isResolved && (
          <span className="comment-bubble-resolved">
            <CheckCircle2 size={14} />
            Resolved
          </span>
        )}
        {!isResolved && (
          <button
            className="comment-bubble-delete"
            onClick={() => onDelete(comment.id)}
            title="Delete comment"
          >
            &times;
          </button>
        )}
      </div>
      <div className="comment-bubble-body">{comment.body}</div>
      {comment.replies?.length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <div key={reply.id} className="comment-reply">
              <div className="comment-reply-header">
                <Author user={reply.author === 'user'} />
                <span className="comment-bubble-time">{timeAgo(reply.createdAt)}</span>
              </div>
              <div className="comment-reply-body">{reply.body}</div>
            </div>
          ))}
        </div>
      )}
      {replying ? (
        <ReplyForm id={comment.id} onClose={() => setReplying(false)} />
      ) : (
        <button className="btn btn-sm comment-reply-button" onClick={() => setReplying(true)}>
          <Reply size={14} />
          {isResolved ? 'Reply and reopen' : 'Reply'}
        </button>
      )}
    </div>
  )
}
