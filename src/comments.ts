import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import type { ReviewComment, CommentReply } from './types.js'

export interface CommentStore {
  getAll(): Promise<ReviewComment[]>
  add(comment: ReviewComment): Promise<ReviewComment>
  update(id: string, fields: { body?: string; status?: ReviewComment['status'] }): Promise<ReviewComment | null>
  remove(id: string): Promise<boolean>
  addReply(commentId: string, reply: CommentReply): Promise<ReviewComment | null>
}

export class LocalCommentStore implements CommentStore {
  private comments: ReviewComment[]

  constructor(private readonly file?: string) {
    this.comments = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
    if (!Array.isArray(this.comments)) throw new Error('Expected a JSON array of review comments')
  }

  private save(comments: ReviewComment[]) {
    if (this.file) {
      const tmp = `${this.file}.${process.pid}.tmp`
      writeFileSync(tmp, JSON.stringify(comments), { mode: 0o600 })
      renameSync(tmp, this.file)
    }
    this.comments = comments
  }

  async getAll(): Promise<ReviewComment[]> {
    return this.comments
  }

  async add(comment: ReviewComment): Promise<ReviewComment> {
    this.save([...this.comments, comment])
    return comment
  }

  private change(id: string, edit: (comment: ReviewComment) => void) {
    const index = this.comments.findIndex((c) => c.id === id)
    if (index === -1) return null
    const comment = { ...this.comments[index] }
    edit(comment)
    this.save(this.comments.with(index, comment))
    return comment
  }

  async update(id: string, fields: { body?: string; status?: ReviewComment['status'] }): Promise<ReviewComment | null> {
    return this.change(id, (comment) => {
      if (fields.body !== undefined) comment.body = fields.body
      if (fields.status !== undefined) comment.status = fields.status
    })
  }

  async remove(id: string): Promise<boolean> {
    const index = this.comments.findIndex((c) => c.id === id)
    if (index === -1) return false
    this.save(this.comments.toSpliced(index, 1))
    return true
  }

  async addReply(commentId: string, reply: CommentReply): Promise<ReviewComment | null> {
    return this.change(commentId, (comment) => {
      comment.replies = [...comment.replies, reply]
      if (reply.author === 'user') comment.status = 'open'
    })
  }
}
