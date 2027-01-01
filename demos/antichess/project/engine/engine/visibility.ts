import type {
  ChessBoard,
  ChessColor,
  GameState,
  Position,
  VisibilityState,
} from '@chess/shared'

function toKey(position: Position): string {
  return `${position.file},${position.rank}`
}

function fromKey(key: string): Position {
  const [file, rank] = key.split(',').map(Number)
  return { file, rank }
}

function isInsideBoard(file: number, rank: number): boolean {
  return file >= 0 && file <= 7 && rank >= 0 && rank <= 7
}

export function computeVisibilityState(board: ChessBoard): VisibilityState {
  const whiteVisible = new Set<string>()
  const blackVisible = new Set<string>()

  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]

      if (!piece) {
        continue
      }

      const targetSet = piece.color === 'white' ? whiteVisible : blackVisible

      for (let rankOffset = -1; rankOffset <= 1; rankOffset += 1) {
        for (let fileOffset = -1; fileOffset <= 1; fileOffset += 1) {
          const nextFile = file + fileOffset
          const nextRank = rank + rankOffset

          if (!isInsideBoard(nextFile, nextRank)) {
            continue
          }

          targetSet.add(toKey({ file: nextFile, rank: nextRank }))
        }
      }
    }
  }

  return {
    visibleToWhite: Array.from(whiteVisible, fromKey),
    visibleToBlack: Array.from(blackVisible, fromKey),
  }
}

export function getVisibleBoardForColor(
  board: ChessBoard,
  visibility: VisibilityState,
  perspective: ChessColor
): ChessBoard {
  const visibleSet = new Set(
    (perspective === 'white'
      ? visibility.visibleToWhite
      : visibility.visibleToBlack
    ).map(toKey)
  )

  return board.map((row, rank) =>
    row.map((piece, file) => {
      if (!piece) {
        return null
      }

      if (piece.color === perspective) {
        return { ...piece }
      }

      return visibleSet.has(toKey({ file, rank })) ? { ...piece } : null
    })
  )
}

export function getVisibleGameStateForColor(
  state: GameState,
  perspective: ChessColor
): GameState {
  if (state.variant !== 'blindChess') {
    return {
      ...state,
      board: state.board.map((row) =>
        row.map((piece) => (piece ? { ...piece } : null))
      ),
    }
  }

  const visibility = state.visibility ?? computeVisibilityState(state.board)

  return {
    ...state,
    visibility,
    board: getVisibleBoardForColor(state.board, visibility, perspective),
  }
}
