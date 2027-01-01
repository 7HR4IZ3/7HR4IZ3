import type { ChessColor, GameState, MoveSubmitAction } from '@chess/shared'

import {
  canPieceMove,
  countPieces,
  hasAnyCapture,
  hasAnyLegalMove,
} from './move-rules'
import type {
  RulesModule,
  VariantMoveValidationResult,
  VariantPostMoveOutcome,
} from './types'

export const antiChessRulesModule: RulesModule = {
  variant: 'antiChess',
  validateMove(
    state: GameState,
    action: MoveSubmitAction
  ): VariantMoveValidationResult {
    const sourcePiece =
      state.board[action.move.from.rank][action.move.from.file]
    const targetPiece = state.board[action.move.to.rank][action.move.to.file]

    if (!sourcePiece) {
      return {
        code: 'MISSING_SOURCE_PIECE',
        message: 'No piece exists at source square',
      }
    }

    const isCapture = Boolean(
      targetPiece && targetPiece.color !== action.actorColor
    )

    if (
      !canPieceMove(
        state.board,
        sourcePiece,
        action.move.from,
        action.move.to,
        isCapture
      )
    ) {
      return {
        code: 'ILLEGAL_PIECE_MOVEMENT',
        message: 'Piece cannot move to destination under anti-chess rules',
      }
    }

    const captureRequired = hasAnyCapture(state.board, action.actorColor)

    if (captureRequired && !isCapture) {
      return {
        code: 'ANTICHESS_CAPTURE_REQUIRED',
        message: 'A capture is available and must be played',
      }
    }

    return null
  },
  evaluatePostMove(
    state: GameState,
    actorColor: ChessColor
  ): VariantPostMoveOutcome {
    const opponent: ChessColor = actorColor === 'white' ? 'black' : 'white'

    if (countPieces(state.board, actorColor) === 0) {
      return {
        gameStatus: 'checkmate',
        winner: actorColor,
        reason: 'antiChess.no-pieces',
      }
    }

    if (!hasAnyLegalMove(state.board, actorColor)) {
      return {
        gameStatus: 'checkmate',
        winner: actorColor,
        reason: 'antiChess.no-legal-moves',
      }
    }

    if (countPieces(state.board, opponent) === 0) {
      return {
        gameStatus: 'checkmate',
        winner: opponent,
        reason: 'antiChess.no-pieces',
      }
    }

    if (!hasAnyLegalMove(state.board, opponent)) {
      return {
        gameStatus: 'checkmate',
        winner: opponent,
        reason: 'antiChess.no-legal-moves',
      }
    }

    return null
  },
}
