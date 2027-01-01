import type { z } from 'zod'

import { PositionSchema } from './schemas'

export function parseWithSchema<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  value: unknown
): z.infer<TSchema> {
  return schema.parse(value)
}

export function safeParseWithSchema<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  value: unknown
) {
  return schema.safeParse(value)
}

export function isSamePosition(a: unknown, b: unknown): boolean {
  const parsedA = PositionSchema.safeParse(a)
  const parsedB = PositionSchema.safeParse(b)

  if (!parsedA.success || !parsedB.success) {
    return false
  }

  return (
    parsedA.data.file === parsedB.data.file &&
    parsedA.data.rank === parsedB.data.rank
  )
}

export function toSquareLabel(file: number, rank: number): string {
  const files = 'abcdefgh'

  if (file < 0 || file > 7 || rank < 0 || rank > 7) {
    throw new Error('Invalid board coordinate')
  }

  return `${files[file]}${rank + 1}`
}
