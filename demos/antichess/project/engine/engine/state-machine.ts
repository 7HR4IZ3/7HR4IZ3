import {
  type ApiError,
  type ChessBoard,
  type ChessColor,
  type ChessPiece,
  EngineActionSchema,
  type GameState,
  GameStateSchema,
  type GameVariant,
  type MatchEvent,
  MatchEventSchema,
  type Move,
  type MoveInput,
  type Position,
} from '@chess/shared'

import { validateActionLegality } from './legality'
import { getRulesModule } from './variants'
import { computeVisibilityState } from './visibility'

export type TransitionSuccess = {
  ok: true
  state: GameState
  events: MatchEvent[]
}

export type TransitionFailure = {
  ok: false
  state: GameState
  error: ApiError
  events: MatchEvent[]
}

export type TransitionResult = TransitionSuccess | TransitionFailure

export function transitionGameState(
  currentState: GameState,
  actionInput: unknown
): TransitionResult {
  const stateResult = GameStateSchema.safeParse(currentState)

  if (!stateResult.success) {
    return {
      ok: false,
      state: createInitialGameState({
        id: currentState.id || 'invalid-state-fallback',
      }),
      error: {
        code: 'INVALID_STATE_PAYLOAD',
        message: 'Current game state failed schema validation',
        details: stateResult.error.issues,
      },
      events: [],
    }
  }

  const parsedState = stateResult.data
  const parsedAction = EngineActionSchema.safeParse(actionInput)

  if (!parsedAction.success) {
    return {
      ok: false,
      state: parsedState,
      error: {
        code: 'INVALID_ACTION_PAYLOAD',
        message: 'Action payload failed schema validation',
        details: parsedAction.error.issues,
      },
      events: [],
    }
  }

  const action = parsedAction.data
  const legalityResult = validateActionLegality(parsedState, action)

  if (!legalityResult.ok) {
    return {
      ok: false,
      state: parsedState,
      error: legalityResult.error,
      events: [],
    }
  }

  switch (action.type) {
    case 'match.start':
      return normalizeTransitionResult(
        startMatch(parsedState, action.timestamp)
      )
    case 'match.abort':
      return normalizeTransitionResult(
        abortMatch(parsedState, action.timestamp)
      )
    case 'match.resign':
      return normalizeTransitionResult(
        resignMatch(parsedState, action.actorColor, action.timestamp)
      )
    case 'move.submit':
      return normalizeTransitionResult(
        submitMove(
          parsedState,
          action.actorColor,
          action.move,
          action.timestamp
        )
      )
    default:
      return unreachableAction(action)
  }
}

function normalizeTransitionResult(
  result: TransitionSuccess
): TransitionResult {
  const stateResult = GameStateSchema.safeParse(result.state)

  if (!stateResult.success) {
    return {
      ok: false,
      state: result.state,
      error: {
        code: 'INVALID_NEXT_STATE',
        message: 'Transition produced an invalid game state',
        details: stateResult.error.issues,
      },
      events: [],
    }
  }

  for (const event of result.events) {
    const eventResult = MatchEventSchema.safeParse(event)

    if (!eventResult.success) {
      return {
        ok: false,
        state: result.state,
        error: {
          code: 'INVALID_EVENT_PAYLOAD',
          message: 'Transition produced an invalid event payload',
          details: eventResult.error.issues,
        },
        events: [],
      }
    }
  }

  return result
}

function unreachableAction(action: never): TransitionFailure {
  return {
    ok: false,
    state: createInitialGameState({ id: 'unreachable-action-fallback' }),
    error: {
      code: 'UNSUPPORTED_ACTION',
      message: `Unsupported action type: ${String(action)}`,
    },
    events: [],
  }
}

export function createInitialGameState(input: {
  id: string
  variant?: GameVariant
  setupSeed?: string
}): GameState {
  const variant = input.variant ?? 'classic'
  const setupSeed =
    variant === 'inbalanceChess' ? (input.setupSeed ?? input.id) : undefined

  return withVisibility({
    id: input.id,
    variant,
    setupSeed,
    board: createInitialBoard(variant, setupSeed),
    currentPlayer: 'white',
    moveHistory: [],
    gameStatus: 'pending',
    turnNumber: 1,
  })
}

function startMatch(state: GameState, timestamp: number): TransitionSuccess {
  const nextState = withVisibility({
    ...state,
    gameStatus: 'playing',
  })

  return {
    ok: true,
    state: nextState,
    events: [
      createMatchEvent(state.id, 'match.started', timestamp, {
        gameStatus: nextState.gameStatus,
      }),
      createMatchEvent(state.id, 'state.updated', timestamp, {
        turnNumber: nextState.turnNumber,
        currentPlayer: nextState.currentPlayer,
        gameStatus: nextState.gameStatus,
      }),
    ],
  }
}

function abortMatch(state: GameState, timestamp: number): TransitionSuccess {
  const nextState = withVisibility({
    ...state,
    gameStatus: 'aborted',
  })

  return {
    ok: true,
    state: nextState,
    events: [
      createMatchEvent(state.id, 'game.ended', timestamp, {
        reason: 'aborted',
      }),
      createMatchEvent(state.id, 'state.updated', timestamp, {
        turnNumber: nextState.turnNumber,
        currentPlayer: nextState.currentPlayer,
        gameStatus: nextState.gameStatus,
      }),
    ],
  }
}

function resignMatch(
  state: GameState,
  actorColor: ChessColor,
  timestamp: number
): TransitionSuccess {
  const winner: ChessColor = actorColor === 'white' ? 'black' : 'white'
  const nextState = withVisibility({
    ...state,
    gameStatus: 'resigned',
  })

  return {
    ok: true,
    state: nextState,
    events: [
      createMatchEvent(state.id, 'game.ended', timestamp, {
        reason: 'resigned',
        winner,
        resignedBy: actorColor,
      }),
      createMatchEvent(state.id, 'state.updated', timestamp, {
        turnNumber: nextState.turnNumber,
        currentPlayer: nextState.currentPlayer,
        gameStatus: nextState.gameStatus,
      }),
    ],
  }
}

function submitMove(
  state: GameState,
  actorColor: ChessColor,
  moveInput: MoveInput,
  timestamp: number
): TransitionSuccess {
  const board = cloneBoard(state.board)
  const movingPiece = board[moveInput.from.rank][moveInput.from.file]

  if (!movingPiece) {
    throw new Error('Move legality should prevent missing source piece')
  }

  const capturedPiece = board[moveInput.to.rank][moveInput.to.file] ?? undefined
  const movedPiece: ChessPiece = {
    ...movingPiece,
    hasMoved: true,
  }

  board[moveInput.from.rank][moveInput.from.file] = null
  board[moveInput.to.rank][moveInput.to.file] = movedPiece

  const move: Move = {
    from: moveInput.from,
    to: moveInput.to,
    piece: movedPiece,
    capturedPiece,
    promotion: moveInput.promotion,
    timestamp,
  }

  const baseNextState: GameState = {
    ...state,
    board,
    currentPlayer: actorColor === 'white' ? 'black' : 'white',
    moveHistory: [...state.moveHistory, move],
    turnNumber: state.turnNumber + 1,
    gameStatus: 'playing' as const,
  }

  const rulesModule = getRulesModule(state.variant)
  const postMoveOutcome = rulesModule.evaluatePostMove?.(
    baseNextState,
    actorColor
  )
  const resolvedGameStatus = postMoveOutcome?.gameStatus ?? 'playing'
  const isTerminalStatus =
    resolvedGameStatus !== 'playing' && resolvedGameStatus !== 'check'

  move.isCheck =
    resolvedGameStatus === 'check' || resolvedGameStatus === 'checkmate'
  move.isCheckmate = resolvedGameStatus === 'checkmate'

  const resolvedState = withVisibility({
    ...baseNextState,
    gameStatus: resolvedGameStatus,
  })

  if (postMoveOutcome && isTerminalStatus) {
    const terminalState = resolvedState

    return {
      ok: true,
      state: terminalState,
      events: [
        createMatchEvent(state.id, 'move.submitted', timestamp, {
          from: move.from,
          to: move.to,
          pieceId: move.piece.id,
          actorColor,
          capturedPieceId: move.capturedPiece?.id,
        }),
        createMatchEvent(state.id, 'game.ended', timestamp, {
          reason: postMoveOutcome.reason,
          winner: postMoveOutcome.winner,
        }),
        createMatchEvent(state.id, 'state.updated', timestamp, {
          turnNumber: terminalState.turnNumber,
          currentPlayer: terminalState.currentPlayer,
          gameStatus: terminalState.gameStatus,
        }),
      ],
    }
  }

  return {
    ok: true,
    state: resolvedState,
    events: [
      createMatchEvent(state.id, 'move.submitted', timestamp, {
        from: move.from,
        to: move.to,
        pieceId: move.piece.id,
        actorColor,
        capturedPieceId: move.capturedPiece?.id,
      }),
      createMatchEvent(state.id, 'state.updated', timestamp, {
        turnNumber: resolvedState.turnNumber,
        currentPlayer: resolvedState.currentPlayer,
        gameStatus: resolvedState.gameStatus,
      }),
    ],
  }
}

function withVisibility(state: GameState): GameState {
  if (state.variant !== 'blindChess') {
    return state
  }

  return {
    ...state,
    visibility: computeVisibilityState(state.board),
  }
}

function createMatchEvent(
  matchId: string,
  type: MatchEvent['type'],
  timestamp: number,
  payload: MatchEvent['payload']
): MatchEvent {
  return {
    matchId,
    type,
    timestamp,
    payload,
  }
}

function cloneBoard(board: ChessBoard): ChessBoard {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)))
}

function createInitialBoard(
  variant: GameVariant,
  setupSeed?: string
): ChessBoard {
  if (variant === 'inbalanceChess') {
    return createInbalanceBoard(setupSeed ?? 'inbalance-default-seed')
  }

  const backRank: ChessPiece['type'][] = [
    'rook',
    'knight',
    'bishop',
    'queen',
    'king',
    'bishop',
    'knight',
    'rook',
  ]

  const board: ChessBoard = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  )

  for (let file = 0; file < 8; file += 1) {
    board[0][file] = createPiece(backRank[file], 'white', file, 0)
    board[1][file] = createPiece('pawn', 'white', file, 1)
    board[6][file] = createPiece('pawn', 'black', file, 6)
    board[7][file] = createPiece(backRank[file], 'black', file, 7)
  }

  return board
}

function createInbalanceBoard(seed: string): ChessBoard {
  const board: ChessBoard = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  )

  const whiteSeededRng = createSeededRandom(`${seed}:white`)
  const blackSeededRng = createSeededRandom(`${seed}:black`)

  const whitePieces = shufflePieces(createInbalancePiecePool(), whiteSeededRng)
  const blackPieces = shufflePieces(createInbalancePiecePool(), blackSeededRng)

  let index = 0

  for (let rank = 0; rank <= 1; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const type = whitePieces[index]
      board[rank][file] = createPiece(type, 'white', file, rank)
      index += 1
    }
  }

  index = 0

  for (let rank = 6; rank <= 7; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const type = blackPieces[index]
      board[rank][file] = createPiece(type, 'black', file, rank)
      index += 1
    }
  }

  return board
}

function createInbalancePiecePool(): ChessPiece['type'][] {
  return [
    'king',
    'queen',
    'rook',
    'rook',
    'bishop',
    'bishop',
    'knight',
    'knight',
    'pawn',
    'pawn',
    'pawn',
    'pawn',
    'pawn',
    'pawn',
    'pawn',
    'pawn',
  ]
}

function shufflePieces(
  pieces: ChessPiece['type'][],
  random: () => number
): ChessPiece['type'][] {
  const next = [...pieces]

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    const temp = next[index]
    next[index] = next[swapIndex]
    next[swapIndex] = temp
  }

  return next
}

function createSeededRandom(seed: string): () => number {
  let hash = 2166136261

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  let value = hash >>> 0

  return () => {
    value += 0x6d2b79f5
    let mixed = Math.imul(value ^ (value >>> 15), value | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

function createPiece(
  type: ChessPiece['type'],
  color: ChessColor,
  file: number,
  rank: number
): ChessPiece {
  return {
    id: `${color}-${type}-${file}-${rank}`,
    type,
    color,
    hasMoved: false,
  }
}

export function getPieceAtPosition(
  state: GameState,
  position: Position
): ChessPiece | null {
  return state.board[position.rank][position.file]
}
