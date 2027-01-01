import {
  type ApiError,
  type ChessColor,
  type EngineAction,
  type GameState,
  type MoveInput,
  type MoveSubmitAction,
} from '@chess/shared'

import { getRulesModule } from './variants'

type LegalitySuccess = { ok: true }
type LegalityFailure = { ok: false; error: ApiError }

export type LegalityResult = LegalitySuccess | LegalityFailure

export function validateActionLegality(
  state: GameState,
  action: EngineAction
): LegalityResult {
  switch (action.type) {
    case 'match.start':
      if (state.gameStatus !== 'pending') {
        return illegal(
          'MATCH_ALREADY_STARTED',
          'Match can only start from pending state'
        )
      }

      return { ok: true }

    case 'match.abort':
      if (
        state.gameStatus === 'aborted' ||
        state.gameStatus === 'resigned' ||
        state.gameStatus === 'checkmate' ||
        state.gameStatus === 'stalemate' ||
        state.gameStatus === 'draw'
      ) {
        return illegal(
          'MATCH_ALREADY_FINISHED',
          'Cannot abort a completed match'
        )
      }

      return { ok: true }

    case 'match.resign':
      if (state.gameStatus !== 'playing' && state.gameStatus !== 'check') {
        return illegal(
          'MATCH_NOT_ACTIVE',
          'Cannot resign when match is not active'
        )
      }

      return { ok: true }

    case 'move.submit':
      return validateMoveSubmission(state, action)

    default:
      return illegal('UNSUPPORTED_ACTION', 'Unsupported action')
  }
}

export function getLegalMoves(
  state: GameState,
  actorColor: ChessColor = state.currentPlayer
): MoveInput[] {
  const evaluationState =
    actorColor === state.currentPlayer
      ? state
      : {
          ...state,
          currentPlayer: actorColor,
        }

  const moves: MoveInput[] = []

  for (let fromRank = 0; fromRank < 8; fromRank += 1) {
    for (let fromFile = 0; fromFile < 8; fromFile += 1) {
      const piece = evaluationState.board[fromRank][fromFile]

      if (!piece || piece.color !== actorColor) {
        continue
      }

      for (let toRank = 0; toRank < 8; toRank += 1) {
        for (let toFile = 0; toFile < 8; toFile += 1) {
          const move: MoveInput = {
            from: { file: fromFile, rank: fromRank },
            to: { file: toFile, rank: toRank },
          }

          const result = validateMoveSubmission(evaluationState, {
            type: 'move.submit',
            actorColor,
            move,
            timestamp: 0,
          })

          if (result.ok) {
            moves.push(move)
          }
        }
      }
    }
  }

  return moves
}

function validateMoveSubmission(
  state: GameState,
  action: MoveSubmitAction
): LegalityResult {
  if (state.gameStatus !== 'playing' && state.gameStatus !== 'check') {
    return illegal(
      'MATCH_NOT_ACTIVE',
      'Moves can only be made in active matches'
    )
  }

  if (state.currentPlayer !== action.actorColor) {
    return illegal('WRONG_TURN', 'Move actor does not match current turn')
  }

  const { from, to } = action.move

  if (from.file === to.file && from.rank === to.rank) {
    return illegal('INVALID_MOVE', 'Source and destination must be different')
  }

  const sourcePiece = state.board[from.rank][from.file]

  if (!sourcePiece) {
    return illegal('MISSING_SOURCE_PIECE', 'No piece exists at source square')
  }

  if (sourcePiece.color !== action.actorColor) {
    return illegal('PIECE_OWNERSHIP_MISMATCH', 'Cannot move opponent piece')
  }

  const targetPiece = state.board[to.rank][to.file]

  if (targetPiece && targetPiece.color === action.actorColor) {
    return illegal(
      'INVALID_CAPTURE',
      'Cannot capture a piece of the same color'
    )
  }

  const rulesModule = getRulesModule(state.variant)
  const variantError = rulesModule.validateMove(state, action)

  if (variantError) {
    return {
      ok: false,
      error: variantError,
    }
  }

  return { ok: true }
}

function illegal(code: string, message: string): LegalityFailure {
  return {
    ok: false,
    error: {
      code,
      message,
    },
  }
}
