import type {
  ApiError,
  ChessColor,
  GameState,
  GameVariant,
  MoveSubmitAction,
} from '@chess/shared'

export type VariantMoveValidationResult = ApiError | null

export type VariantPostMoveOutcome = {
  gameStatus: GameState['gameStatus']
  winner?: ChessColor
  reason: string
} | null

export interface RulesModule {
  variant: GameVariant
  validateMove(
    state: GameState,
    action: MoveSubmitAction
  ): VariantMoveValidationResult
  evaluatePostMove?(
    state: GameState,
    actorColor: ChessColor
  ): VariantPostMoveOutcome
}
