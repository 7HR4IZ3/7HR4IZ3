import type { GameVariant } from '@chess/shared'

import { antiChessRulesModule } from './anti-chess'
import { blindChessRulesModule } from './blind-chess'
import { classicRulesModule } from './classic'
import { inbalanceChessRulesModule } from './inbalance-chess'
import type { RulesModule } from './types'

const rulesRegistry: Partial<Record<GameVariant, RulesModule>> = {
  antiChess: antiChessRulesModule,
  blindChess: blindChessRulesModule,
  classic: classicRulesModule,
  inbalanceChess: inbalanceChessRulesModule,
}

export function registerRulesModule(module: RulesModule): void {
  rulesRegistry[module.variant] = module
}

export function getRulesModule(variant: GameVariant): RulesModule {
  return rulesRegistry[variant] ?? classicRulesModule
}
