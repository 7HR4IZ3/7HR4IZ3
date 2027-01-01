import type { ChessColor, GameState, MoveSubmitAction } from '@chess/shared'

import { classicRulesModule } from './classic'
import type { RulesModule, VariantMoveValidationResult } from './types'

export const inbalanceChessRulesModule: RulesModule = {
  variant: 'inbalanceChess',
  validateMove(
    state: GameState,
    action: MoveSubmitAction
  ): VariantMoveValidationResult {
    return classicRulesModule.validateMove(state, action)
  },
  evaluatePostMove(state: GameState, actorColor: ChessColor) {
    return classicRulesModule.evaluatePostMove?.(state, actorColor) ?? null
  },
}
