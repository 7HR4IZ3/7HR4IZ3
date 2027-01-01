import type { ChessBoard, ChessColor, ChessPiece, Position } from '@chess/shared'

function isInsideBoard(position: Position): boolean {
  return (
    position.file >= 0 &&
    position.file <= 7 &&
    position.rank >= 0 &&
    position.rank <= 7
  )
}

function isPathClear(board: ChessBoard, from: Position, to: Position): boolean {
  const fileStep = Math.sign(to.file - from.file)
  const rankStep = Math.sign(to.rank - from.rank)

  let file = from.file + fileStep
  let rank = from.rank + rankStep

  while (file !== to.file || rank !== to.rank) {
    if (board[rank][file]) {
      return false
    }

    file += fileStep
    rank += rankStep
  }

  return true
}

function canPawnMove(
  board: ChessBoard,
  piece: ChessPiece,
  from: Position,
  to: Position,
  isCapture: boolean
): boolean {
  const direction = piece.color === 'white' ? 1 : -1
  const rankDiff = to.rank - from.rank
  const fileDiff = Math.abs(to.file - from.file)

  if (isCapture) {
    return rankDiff === direction && fileDiff === 1
  }

  if (fileDiff !== 0) {
    return false
  }

  if (rankDiff === direction) {
    return true
  }

  const initialRank = piece.color === 'white' ? 1 : 6

  if (from.rank !== initialRank || rankDiff !== direction * 2) {
    return false
  }

  const middleRank = from.rank + direction
  return board[middleRank][from.file] === null
}

function canKnightMove(from: Position, to: Position): boolean {
  const fileDiff = Math.abs(to.file - from.file)
  const rankDiff = Math.abs(to.rank - from.rank)
  return (
    (fileDiff === 1 && rankDiff === 2) ||
    (fileDiff === 2 && rankDiff === 1)
  )
}

function canKingMove(from: Position, to: Position): boolean {
  const fileDiff = Math.abs(to.file - from.file)
  const rankDiff = Math.abs(to.rank - from.rank)
  return Math.max(fileDiff, rankDiff) === 1
}

export function canPieceMove(
  board: ChessBoard,
  piece: ChessPiece,
  from: Position,
  to: Position,
  isCapture: boolean
): boolean {
  if (!isInsideBoard(from) || !isInsideBoard(to)) {
    return false
  }

  if (from.file === to.file && from.rank === to.rank) {
    return false
  }

  const fileDiff = Math.abs(to.file - from.file)
  const rankDiff = Math.abs(to.rank - from.rank)

  switch (piece.type) {
    case 'pawn':
      return canPawnMove(board, piece, from, to, isCapture)
    case 'rook':
      if (from.file !== to.file && from.rank !== to.rank) {
        return false
      }

      return isPathClear(board, from, to)
    case 'bishop':
      if (fileDiff !== rankDiff) {
        return false
      }

      return isPathClear(board, from, to)
    case 'queen':
      if (from.file === to.file || from.rank === to.rank || fileDiff === rankDiff) {
        return isPathClear(board, from, to)
      }

      return false
    case 'knight':
      return canKnightMove(from, to)
    case 'king':
      return canKingMove(from, to)
    default:
      return false
  }
}

export function hasAnyCapture(board: ChessBoard, color: ChessColor): boolean {
  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]

      if (!piece || piece.color !== color) {
        continue
      }

      for (let targetRank = 0; targetRank < 8; targetRank += 1) {
        for (let targetFile = 0; targetFile < 8; targetFile += 1) {
          const target = board[targetRank][targetFile]

          if (!target || target.color === color) {
            continue
          }

          if (
            canPieceMove(
              board,
              piece,
              { file, rank },
              { file: targetFile, rank: targetRank },
              true
            )
          ) {
            return true
          }
        }
      }
    }
  }

  return false
}

export function hasAnyLegalMove(board: ChessBoard, color: ChessColor): boolean {
  const captureRequired = hasAnyCapture(board, color)

  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]

      if (!piece || piece.color !== color) {
        continue
      }

      for (let targetRank = 0; targetRank < 8; targetRank += 1) {
        for (let targetFile = 0; targetFile < 8; targetFile += 1) {
          const target = board[targetRank][targetFile]
          const isCapture = Boolean(target && target.color !== color)

          if (target && target.color === color) {
            continue
          }

          if (captureRequired && !isCapture) {
            continue
          }

          if (
            canPieceMove(
              board,
              piece,
              { file, rank },
              { file: targetFile, rank: targetRank },
              isCapture
            )
          ) {
            return true
          }
        }
      }
    }
  }

  return false
}

export function countPieces(board: ChessBoard, color: ChessColor): number {
  let count = 0

  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]

      if (piece && piece.color === color) {
        count += 1
      }
    }
  }

  return count
}
