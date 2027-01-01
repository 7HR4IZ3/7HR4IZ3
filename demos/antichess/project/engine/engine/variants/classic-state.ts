import type {
  ChessBoard,
  ChessColor,
  ChessPiece,
  GameState,
  Position,
} from '@chess/shared'

import { canPieceMove } from './move-rules'
import type { VariantPostMoveOutcome } from './types'

function cloneBoard(board: ChessBoard): ChessBoard {
  return board.map((rank) => rank.map((piece) => (piece ? { ...piece } : null)))
}

function applyMove(
  board: ChessBoard,
  from: Position,
  to: Position
): ChessBoard {
  const nextBoard = cloneBoard(board)
  const movingPiece = nextBoard[from.rank][from.file]

  if (!movingPiece) {
    return nextBoard
  }

  nextBoard[from.rank][from.file] = null
  nextBoard[to.rank][to.file] = {
    ...movingPiece,
    hasMoved: true,
  }

  return nextBoard
}

function findKing(board: ChessBoard, color: ChessColor): Position | null {
  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]
      if (piece && piece.color === color && piece.type === 'king') {
        return { file, rank }
      }
    }
  }

  return null
}

function isSquareAttacked(
  board: ChessBoard,
  square: Position,
  byColor: ChessColor
): boolean {
  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const attacker = board[rank][file]

      if (!attacker || attacker.color !== byColor) {
        continue
      }

      if (canPieceMove(board, attacker, { file, rank }, square, true)) {
        return true
      }
    }
  }

  return false
}

export function isKingInCheck(board: ChessBoard, color: ChessColor): boolean {
  const kingPosition = findKing(board, color)

  if (!kingPosition) {
    return true
  }

  const attackerColor: ChessColor = color === 'white' ? 'black' : 'white'
  return isSquareAttacked(board, kingPosition, attackerColor)
}

export function wouldLeaveKingInCheck(
  board: ChessBoard,
  color: ChessColor,
  from: Position,
  to: Position
): boolean {
  const simulated = applyMove(board, from, to)
  return isKingInCheck(simulated, color)
}

export function hasAnyLegalClassicMove(
  board: ChessBoard,
  color: ChessColor
): boolean {
  for (let fromRank = 0; fromRank < 8; fromRank += 1) {
    for (let fromFile = 0; fromFile < 8; fromFile += 1) {
      const piece = board[fromRank][fromFile]

      if (!piece || piece.color !== color) {
        continue
      }

      for (let toRank = 0; toRank < 8; toRank += 1) {
        for (let toFile = 0; toFile < 8; toFile += 1) {
          if (fromRank === toRank && fromFile === toFile) {
            continue
          }

          const target = board[toRank][toFile]
          if (target && target.color === color) {
            continue
          }

          if (target?.type === 'king') {
            continue
          }

          const isCapture = Boolean(target && target.color !== color)
          const from = { file: fromFile, rank: fromRank }
          const to = { file: toFile, rank: toRank }

          if (!canPieceMove(board, piece, from, to, isCapture)) {
            continue
          }

          if (wouldLeaveKingInCheck(board, color, from, to)) {
            continue
          }

          return true
        }
      }
    }
  }

  return false
}

export function evaluateClassicPostMove(
  state: GameState,
  actorColor: ChessColor
): VariantPostMoveOutcome {
  const defendingColor = state.currentPlayer
  const inCheck = isKingInCheck(state.board, defendingColor)
  const hasLegalMove = hasAnyLegalClassicMove(state.board, defendingColor)

  if (!hasLegalMove && inCheck) {
    return {
      gameStatus: 'checkmate',
      winner: actorColor,
      reason: 'classic.checkmate',
    }
  }

  if (!hasLegalMove) {
    return {
      gameStatus: 'stalemate',
      reason: 'classic.stalemate',
    }
  }

  if (inCheck) {
    return {
      gameStatus: 'check',
      reason: 'classic.check',
    }
  }

  return null
}

export function isKingCaptureAttempt(
  board: ChessBoard,
  to: Position,
  actorColor: ChessColor
): boolean {
  const target = board[to.rank][to.file]
  return Boolean(
    target && target.type === 'king' && target.color !== actorColor
  )
}
