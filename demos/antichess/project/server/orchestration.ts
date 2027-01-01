import type { ChessColor, GameState, MoveInput } from '@chess/shared'

export type AiTurnLog = {
  matchId: string
  timestamp: number
  actorColor: ChessColor
  provider: string
  model: string
  prompt: string
  responseText: string
  legalMovesUci: string[]
  selectedMoveUci?: string
  accepted: boolean
  rejectionReason?: string
}

export function buildGroundedPrompt(input: {
  state: GameState
  actorColor: ChessColor
  legalMovesUci: string[]
}): string {
  return [
    'You are a chess move-selection agent.',
    'Return exactly one legal move in UCI format (example: e2e4 or e7e8q).',
    'Do not add explanation, punctuation, or multiple moves.',
    `Variant: ${input.state.variant}`,
    `Actor: ${input.actorColor}`,
    `Turn: ${input.state.turnNumber}`,
    `GameStatus: ${input.state.gameStatus}`,
    `LegalMoves: ${input.legalMovesUci.join(',')}`,
    `BoardStateJSON: ${JSON.stringify(input.state.board)}`,
  ].join('\n')
}

export function extractUciMoveFromText(text: string): string | null {
  const normalized = text.trim().toLowerCase()

  const exact = normalized.match(/^[a-h][1-8][a-h][1-8][qrbn]?$/)

  if (exact) {
    return exact[0]
  }

  const embedded = normalized.match(/\b[a-h][1-8][a-h][1-8][qrbn]?\b/)
  return embedded ? embedded[0] : null
}

export function moveInputToUci(move: MoveInput): string {
  const from = `${fileIndexToChar(move.from.file)}${move.from.rank + 1}`
  const to = `${fileIndexToChar(move.to.file)}${move.to.rank + 1}`
  const promotion = move.promotion ? pieceToPromotionChar(move.promotion) : ''

  return `${from}${to}${promotion}`
}

export function uciToMoveInput(uci: string): MoveInput | null {
  const normalized = uci.trim().toLowerCase()

  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(normalized)) {
    return null
  }

  const fromFile = charToFileIndex(normalized[0])
  const fromRank = Number(normalized[1]) - 1
  const toFile = charToFileIndex(normalized[2])
  const toRank = Number(normalized[3]) - 1
  const promotionChar = normalized[4]

  return {
    from: { file: fromFile, rank: fromRank },
    to: { file: toFile, rank: toRank },
    promotion: promotionChar ? promotionCharToPiece(promotionChar) : undefined,
  }
}

function fileIndexToChar(file: number): string {
  return 'abcdefgh'[file] ?? 'a'
}

function charToFileIndex(file: string): number {
  return 'abcdefgh'.indexOf(file)
}

function pieceToPromotionChar(piece: MoveInput['promotion']): string {
  switch (piece) {
    case 'queen':
      return 'q'
    case 'rook':
      return 'r'
    case 'bishop':
      return 'b'
    case 'knight':
      return 'n'
    default:
      return ''
  }
}

function promotionCharToPiece(char: string): MoveInput['promotion'] {
  switch (char) {
    case 'q':
      return 'queen'
    case 'r':
      return 'rook'
    case 'b':
      return 'bishop'
    case 'n':
      return 'knight'
    default:
      return undefined
  }
}
