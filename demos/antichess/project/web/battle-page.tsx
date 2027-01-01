'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import {
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  Swords,
} from 'lucide-react'

import { useAuth } from '@/components/auth/auth-provider'
import { ChessboardJs } from '@/components/chessboard-js'
import { Button } from '@/components/ui/button'
import { getProvider, type AIProviderId } from '@/lib/ai-catalog'
import { api, type Id } from '@chess/convex'
import { createInitialGameState, transitionGameState } from '@chess/engine'
import type { ChessBoard, GameVariant, MoveInput } from '@chess/shared'

type ReplayMove = {
  ply: number
  turn: number
  color: 'white' | 'black'
  uci: string
}

type MoveRow = {
  turn: number
  white: string
  black: string
  whitePly: number
  blackPly: number
}

const FILES = 'abcdefgh'

export default function BattleViewerPage() {
  const { authToken } = useAuth()
  const [replayPly, setReplayPly] = useState<number | null>(null)
  const thinkingRef = useRef<HTMLDivElement | null>(null)
  const moveHistoryRef = useRef<HTMLDivElement | null>(null)
  const params = useParams<{ id: string }>()
  const battleId = params?.id ?? null

  const detail = useQuery(
    api.ai.getBattleDetail,
    authToken && battleId
      ? { authToken, battleId: battleId as Id<'aiBattles'> }
      : 'skip'
  )

  const replay = useMemo(() => {
    if (!detail?.battle) {
      return {
        boards: [] as ChessBoard[],
        moves: [] as ReplayMove[],
      }
    }

    const state0 = createInitialGameState({
      id: String(detail.battle._id),
      variant: detail.battle.variant as GameVariant,
    })

    const started = transitionGameState(state0, {
      type: 'match.start',
      timestamp: Date.now(),
    })

    if (!started.ok) {
      return {
        boards: [] as ChessBoard[],
        moves: [] as ReplayMove[],
      }
    }

    let state = started.state
    const boards: ChessBoard[] = [cloneBoard(state.board)]
    const moves: ReplayMove[] = []

    for (const event of detail.turns) {
      if (!event.accepted || !event.selectedMoveUci) {
        continue
      }

      const moveInput = uciToMoveInput(event.selectedMoveUci)
      if (!moveInput) continue

      const result = transitionGameState(state, {
        type: 'move.submit',
        actorColor: event.actorColor,
        move: moveInput,
        timestamp: event.createdAt,
      })

      if (!result.ok) {
        continue
      }

      state = result.state
      moves.push({
        ply: moves.length + 1,
        turn: Math.floor(moves.length / 2) + 1,
        color: event.actorColor,
        uci: event.selectedMoveUci,
      })
      boards.push(cloneBoard(state.board))
    }

    return { boards, moves }
  }, [detail])

  const activePly = Math.max(0, replay.boards.length - 1)
  const shownPly = replayPly ?? activePly
  const shownBoard = replay.boards[shownPly] ?? null
  const moveRows = useMemo(() => buildMoveRows(replay.moves), [replay.moves])
  const inReplay = replayPly !== null

  useEffect(() => {
    if (!thinkingRef.current) return
    thinkingRef.current.scrollTop = thinkingRef.current.scrollHeight
  }, [detail?.turns.length])

  useEffect(() => {
    if (!moveHistoryRef.current || inReplay) return
    moveHistoryRef.current.scrollTop = moveHistoryRef.current.scrollHeight
  }, [moveRows.length, inReplay])

  if (!authToken) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
        Sign in to view AI battle replay.
      </div>
    )
  }

  if (detail === undefined) {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
        Loading battle replay...
      </div>
    )
  }

  if (!detail || !shownBoard) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
        Battle not found or no replay data available.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              AI Battle
            </p>
            <p className="text-sm text-zinc-300">
              {formatModelLabel(
                detail.battle.whiteProvider as AIProviderId,
                detail.battle.whiteModel
              )}{' '}
              vs{' '}
              {formatModelLabel(
                detail.battle.blackProvider as AIProviderId,
                detail.battle.blackModel
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-emerald-500/15 px-2 py-1 text-xs text-emerald-300">
              {inReplay ? `Replay ${shownPly}/${activePly}` : 'Live'}
            </span>
            <Link href="/arena">
              <Button variant="outline" size="sm">
                Back to Arena
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <div className="rounded-lg border border-white/[0.06] bg-black/20 p-2">
            <ChessboardJs
              board={shownBoard}
              orientation="white"
              draggable={false}
            />
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-zinc-500" />
              <span>
                Status:{' '}
                <span className="text-zinc-200">{detail.battle.status}</span>
              </span>
            </div>
            <p className="mt-1 text-zinc-500">
              Result: {detail.battle.result ?? '-'}
            </p>
          </div>

          <div
            ref={thinkingRef}
            className="max-h-[320px] space-y-2 overflow-y-auto rounded-lg border border-white/[0.06] bg-black/20 p-3"
          >
            <p className="text-xs font-medium text-zinc-400">AI Thinking</p>
            {detail.turns.length === 0 ? (
              <p className="text-xs text-zinc-500">No turn logs yet.</p>
            ) : (
              detail.turns.map((turn) => (
                <div
                  key={turn._id}
                  className="rounded border border-white/[0.06] bg-white/[0.02] px-2 py-1.5 text-xs"
                >
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>
                      Turn {turn.sequence + 1} · {turn.actorColor}
                    </span>
                    <span>
                      {formatModelLabel(
                        turn.provider as AIProviderId,
                        turn.model
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-zinc-300">
                    {turn.selectedMoveUci ?? '-'}
                    {!turn.accepted && turn.rejectionReason
                      ? ` (${turn.rejectionReason})`
                      : ''}
                  </p>
                  <p className="mt-1 text-zinc-500">
                    {summarizeThinking(turn.responseText, turn.accepted)}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <aside className="space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-zinc-300">Move History</p>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setReplayPly(0)}
                disabled={shownPly === 0}
              >
                <SkipBack className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setReplayPly(Math.max(0, shownPly - 1))}
                disabled={shownPly === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  const next = Math.min(activePly, shownPly + 1)
                  setReplayPly(next === activePly ? null : next)
                }}
                disabled={shownPly >= activePly}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setReplayPly(null)}
                disabled={!inReplay}
              >
                <SkipForward className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div
            ref={moveHistoryRef}
            className="max-h-[420px] overflow-y-auto rounded-lg border border-white/[0.06]"
          >
            {moveRows.length === 0 ? (
              <p className="p-3 text-sm text-zinc-500">
                No accepted moves yet.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-zinc-900/95 text-zinc-500">
                  <tr>
                    <th className="px-2 py-2 text-left font-medium">#</th>
                    <th className="px-2 py-2 text-left font-medium">White</th>
                    <th className="px-2 py-2 text-left font-medium">Black</th>
                  </tr>
                </thead>
                <tbody>
                  {moveRows.map((row) => (
                    <tr key={row.turn} className="border-t border-white/[0.06]">
                      <td className="px-2 py-1.5 text-zinc-500">{row.turn}</td>
                      <td className="px-2 py-1.5">
                        <button
                          type="button"
                          className={[
                            'rounded px-1.5 py-0.5 text-left transition-colors',
                            shownPly === row.whitePly
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'text-zinc-300 hover:bg-white/[0.05]',
                          ].join(' ')}
                          onClick={() =>
                            setReplayPly(
                              row.whitePly === activePly ? null : row.whitePly
                            )
                          }
                          disabled={!row.white}
                        >
                          {row.white || '-'}
                        </button>
                      </td>
                      <td className="px-2 py-1.5">
                        <button
                          type="button"
                          className={[
                            'rounded px-1.5 py-0.5 text-left transition-colors',
                            shownPly === row.blackPly
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'text-zinc-300 hover:bg-white/[0.05]',
                          ].join(' ')}
                          onClick={() =>
                            setReplayPly(
                              row.blackPly === activePly ? null : row.blackPly
                            )
                          }
                          disabled={!row.black}
                        >
                          {row.black || '-'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

function cloneBoard(board: ChessBoard): ChessBoard {
  return board.map((rank) => rank.map((piece) => (piece ? { ...piece } : null)))
}

function uciToMoveInput(uci: string): MoveInput | null {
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

function charToFileIndex(file: string): number {
  return FILES.indexOf(file)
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

function buildMoveRows(moveHistory: ReplayMove[]): MoveRow[] {
  const rows: MoveRow[] = []
  for (let i = 0; i < moveHistory.length; i += 2) {
    const whiteMove = moveHistory[i]
    const blackMove = moveHistory[i + 1]
    rows.push({
      turn: Math.floor(i / 2) + 1,
      white: whiteMove?.uci ?? '',
      black: blackMove?.uci ?? '',
      whitePly: i + 1,
      blackPly: i + 2,
    })
  }
  return rows
}

function formatModelLabel(provider: AIProviderId, model: string) {
  const providerInfo = getProvider(provider)
  if (!providerInfo) return model
  const knownModel = providerInfo.models.find(
    (candidate) => candidate === model
  )
  return knownModel ?? model
}

function summarizeThinking(responseText: string, accepted: boolean) {
  const normalized = responseText.replace(/\s+/g, ' ').trim()
  if (!normalized) {
    return accepted
      ? 'No additional reasoning text returned.'
      : 'No parsable move text.'
  }

  if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(normalized)) {
    return accepted
      ? 'Agent returned a direct legal UCI move.'
      : 'Agent returned UCI, but it was rejected.'
  }

  return accepted ? `${normalized}` : `Rejected: ${normalized}`
}
