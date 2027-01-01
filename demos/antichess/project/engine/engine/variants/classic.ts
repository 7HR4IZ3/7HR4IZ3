import type { ChessColor, GameState, MoveSubmitAction } from '@chess/shared'

import type { RulesModule, VariantMoveValidationResult } from './types'
import { canPieceMove } from './move-rules'
import {
  evaluateClassicPostMove,
  isKingCaptureAttempt,
  wouldLeaveKingInCheck,
} from './classic-state'

export const classicRulesModule: RulesModule = {
  variant: 'classic',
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

    if (isKingCaptureAttempt(state.board, action.move.to, action.actorColor)) {
      return {
        code: 'ILLEGAL_KING_CAPTURE',
        message: 'Kings cannot be captured in standard chess variants',
      }
    }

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
        message: 'Piece cannot move to destination under classic rules',
      }
    }

    if (
      wouldLeaveKingInCheck(
        state.board,
        action.actorColor,
        action.move.from,
        action.move.to
      )
    ) {
      return {
        code: 'KING_LEFT_IN_CHECK',
        message: 'Move would leave your king in check',
      }
    }

    return null
  },
  evaluatePostMove(state: GameState, actorColor: ChessColor) {
    return evaluateClassicPostMove(state, actorColor)
  },
}
