import { z } from 'zod'

export const ChessColorSchema = z.enum(['white', 'black'])
export const PieceTypeSchema = z.enum([
  'pawn',
  'rook',
  'knight',
  'bishop',
  'queen',
  'king',
])

export const GameVariantSchema = z.enum([
  'classic',
  'antiChess',
  'aiChess',
  'inbalanceChess',
  'blindChess',
])

export const GameStatusSchema = z.enum([
  'pending',
  'playing',
  'check',
  'checkmate',
  'stalemate',
  'draw',
  'resigned',
  'aborted',
])

export const PositionSchema = z.object({
  file: z.number().int().min(0).max(7),
  rank: z.number().int().min(0).max(7),
})

export const ChessPieceSchema = z.object({
  id: z.string().min(1),
  type: PieceTypeSchema,
  color: ChessColorSchema,
  hasMoved: z.boolean().default(false),
})

export const ChessBoardSchema = z
  .array(z.array(ChessPieceSchema.nullable()).length(8))
  .length(8)

export const MoveSchema = z.object({
  from: PositionSchema,
  to: PositionSchema,
  piece: ChessPieceSchema,
  capturedPiece: ChessPieceSchema.optional(),
  promotion: PieceTypeSchema.optional(),
  notation: z.string().min(1).optional(),
  timestamp: z.number().int().nonnegative(),
  isCheck: z.boolean().optional(),
  isCheckmate: z.boolean().optional(),
})

export const ClockStateSchema = z.object({
  whiteMs: z.number().int().nonnegative(),
  blackMs: z.number().int().nonnegative(),
  incrementMs: z.number().int().nonnegative().default(0),
})

export const VisibilityStateSchema = z.object({
  visibleToWhite: z.array(PositionSchema),
  visibleToBlack: z.array(PositionSchema),
})

export const GameStateSchema = z.object({
  id: z.string().min(1),
  variant: GameVariantSchema,
  setupSeed: z.string().min(1).optional(),
  board: ChessBoardSchema,
  currentPlayer: ChessColorSchema,
  moveHistory: z.array(MoveSchema).default([]),
  gameStatus: GameStatusSchema,
  turnNumber: z.number().int().positive(),
  clocks: ClockStateSchema.optional(),
  visibility: VisibilityStateSchema.optional(),
})

export const MatchEventTypeSchema = z.enum([
  'match.created',
  'match.started',
  'move.submitted',
  'state.updated',
  'clock.updated',
  'evaluation.updated',
  'game.ended',
])

export const MatchEventSchema = z.object({
  matchId: z.string().min(1),
  type: MatchEventTypeSchema,
  timestamp: z.number().int().nonnegative(),
  payload: z.unknown(),
})

export const MoveInputSchema = z.object({
  from: PositionSchema,
  to: PositionSchema,
  promotion: PieceTypeSchema.optional(),
})

export const MatchStartActionSchema = z.object({
  type: z.literal('match.start'),
  timestamp: z.number().int().nonnegative(),
})

export const MoveSubmitActionSchema = z.object({
  type: z.literal('move.submit'),
  actorColor: ChessColorSchema,
  move: MoveInputSchema,
  timestamp: z.number().int().nonnegative(),
})

export const MatchResignActionSchema = z.object({
  type: z.literal('match.resign'),
  actorColor: ChessColorSchema,
  timestamp: z.number().int().nonnegative(),
})

export const MatchAbortActionSchema = z.object({
  type: z.literal('match.abort'),
  timestamp: z.number().int().nonnegative(),
})

export const EngineActionSchema = z.discriminatedUnion('type', [
  MatchStartActionSchema,
  MoveSubmitActionSchema,
  MatchResignActionSchema,
  MatchAbortActionSchema,
])

export const ApiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.unknown().optional(),
})

export const createApiResponseSchema = <T extends z.ZodTypeAny>(
  dataSchema: T
) =>
  z.discriminatedUnion('ok', [
    z.object({
      ok: z.literal(true),
      data: dataSchema,
    }),
    z.object({
      ok: z.literal(false),
      error: ApiErrorSchema,
    }),
  ])

export type ChessColor = z.infer<typeof ChessColorSchema>
export type PieceType = z.infer<typeof PieceTypeSchema>
export type GameVariant = z.infer<typeof GameVariantSchema>
export type GameStatus = z.infer<typeof GameStatusSchema>
export type Position = z.infer<typeof PositionSchema>
export type ChessPiece = z.infer<typeof ChessPieceSchema>
export type ChessBoard = z.infer<typeof ChessBoardSchema>
export type Move = z.infer<typeof MoveSchema>
export type ClockState = z.infer<typeof ClockStateSchema>
export type VisibilityState = z.infer<typeof VisibilityStateSchema>
export type GameState = z.infer<typeof GameStateSchema>
export type MatchEventType = z.infer<typeof MatchEventTypeSchema>
export type MatchEvent = z.infer<typeof MatchEventSchema>
export type MoveInput = z.infer<typeof MoveInputSchema>
export type MatchStartAction = z.infer<typeof MatchStartActionSchema>
export type MoveSubmitAction = z.infer<typeof MoveSubmitActionSchema>
export type MatchResignAction = z.infer<typeof MatchResignActionSchema>
export type MatchAbortAction = z.infer<typeof MatchAbortActionSchema>
export type EngineAction = z.infer<typeof EngineActionSchema>
export type ApiError = z.infer<typeof ApiErrorSchema>
