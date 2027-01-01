'use client'

import { useEffect, useMemo, useRef } from 'react'

import type { ChessBoard } from '@chess/shared'

import {
  BORDER_TYPE,
  Chessboard,
  COLOR,
  INPUT_EVENT_TYPE,
} from 'cm-chessboard/src/Chessboard.js'

type INPUT_EVENT = {
  type: string
  squareFrom?: string
  squareTo?: string
}

type ChessboardJsProps = {
  board: ChessBoard
  orientation: 'white' | 'black'
  draggable?: boolean
  animate?: boolean
  legalMovesUci?: Set<string>
  onDropMove?: (source: string, target: string) => void
}

function boardToFen(board: ChessBoard): string {
  const pieceMap: Record<string, string> = {
    pawn: 'p',
    knight: 'n',
    bishop: 'b',
    rook: 'r',
    queen: 'q',
    king: 'k',
  }

  const ranks: string[] = []

  for (let rank = 7; rank >= 0; rank -= 1) {
    let row = ''
    let empty = 0

    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]

      if (!piece) {
        empty += 1
        continue
      }

      if (empty > 0) {
        row += String(empty)
        empty = 0
      }

      const code = pieceMap[piece.type] ?? 'p'
      row += piece.color === 'white' ? code.toUpperCase() : code
    }

    if (empty > 0) {
      row += String(empty)
    }

    ranks.push(row)
  }

  return `${ranks.join('/')} w - - 0 1`
}

export function ChessboardJs({
  board,
  orientation,
  draggable = false,
  animate = true,
  legalMovesUci,
  onDropMove,
}: ChessboardJsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<Chessboard | null>(null)
  const previousFenRef = useRef<string | null>(null)
  const previousOrientationRef = useRef<'white' | 'black' | null>(null)
  const legalMovesRef = useRef<Set<string>>(new Set())
  const onDropMoveRef = useRef<ChessboardJsProps['onDropMove']>(undefined)

  const fen = useMemo(() => boardToFen(board), [board])

  useEffect(() => {
    legalMovesRef.current = legalMovesUci ?? new Set()
    onDropMoveRef.current = onDropMove
  }, [legalMovesUci, onDropMove])

  useEffect(() => {
    if (!containerRef.current || boardRef.current) {
      return
    }

    boardRef.current = new Chessboard(containerRef.current, {
      assetsUrl: '/chess-assets/',
      position: fen,
      orientation: orientation === 'white' ? COLOR.white : COLOR.black,
      responsive: true,
      style: {
        cssClass: 'default',
        showCoordinates: true,
        borderType: BORDER_TYPE.none,
        pieces: {
          file: 'pieces/standard.svg',
        },
        animationDuration: 180,
      },
    })

    previousFenRef.current = fen
    previousOrientationRef.current = orientation

    return () => {
      boardRef.current?.destroy()
      boardRef.current = null
    }
  }, [fen, orientation])

  useEffect(() => {
    if (!boardRef.current) {
      return
    }

    if (previousOrientationRef.current !== orientation) {
      previousOrientationRef.current = orientation
      void boardRef.current.setOrientation(
        orientation === 'white' ? COLOR.white : COLOR.black,
        false
      )
    }

    if (previousFenRef.current !== fen) {
      previousFenRef.current = fen
      void boardRef.current.setPosition(fen, animate)
    }
  }, [fen, orientation, animate])

  useEffect(() => {
    if (!boardRef.current) {
      return
    }

    if (!draggable) {
      boardRef.current.disableMoveInput()
      return
    }

    boardRef.current.enableMoveInput(
      (event: INPUT_EVENT) => {
        if (event.type !== INPUT_EVENT_TYPE.validateMoveInput) {
          return true
        }

        const from = (event.squareFrom ?? '').toLowerCase()
        const to = (event.squareTo ?? '').toLowerCase()
        const moveUci = `${from}${to}`

        if (
          legalMovesRef.current.size > 0 &&
          !legalMovesRef.current.has(moveUci)
        ) {
          return false
        }

        onDropMoveRef.current?.(from, to)
        return true
      },
      orientation === 'white' ? COLOR.white : COLOR.black
    )
  }, [draggable, orientation])

  return <div ref={containerRef} className="cm-board-shell w-full" />
}
