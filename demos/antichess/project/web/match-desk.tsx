'use client'

import { useMutation, useQuery } from 'convex/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Hand,
  Play,
  SkipBack,
  SkipForward,
  Trophy,
  XCircle,
} from 'lucide-react'

import { useAuth } from '@/components/auth/auth-provider'
import { ChessboardJs } from '@/components/chessboard-js'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { api } from '@chess/convex'
import type {
  ChessBoard,
  ChessColor,
  GameState,
  Move,
  MoveInput,
  Position,
} from '@chess/shared'

type MatchDeskProps = {
  matchId: string
  initialSide?: 'white' | 'black' | 'spectator'
}

type DeskRole = 'white' | 'black' | 'spectator'

type MoveRow = {
  turn: number
  white: string
  black: string
  whitePly: number
  blackPly: number
}

type PromotionChoice = Exclude<MoveInput['promotion'], undefined>

type GameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'draw'
  | 'resignation'
  | 'abort'
  | 'timeout'
  | 'abandonment'

const FILES = 'abcdefgh'

function isPlayerRole(role: DeskRole): role is 'white' | 'black' {
  return role === 'white' || role === 'black'
}

function isActiveGameStatus(status: GameState['gameStatus']) {
  return status === 'playing' || status === 'check'
}

function formatClock(ms?: number) {
  if (typeof ms !== 'number') return '--:--'
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = String(Math.floor(total / 60)).padStart(2, '0')
  const seconds = String(total % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

function positionToSquare(position: Position) {
  return `${FILES[position.file] ?? 'a'}${position.rank + 1}`
}

function squareToPosition(square: string): Position {
  const file = Math.max(0, FILES.indexOf(square[0]?.toLowerCase() ?? 'a'))
  const rank = Math.max(0, Math.min(7, Number(square[1]) - 1 || 0))
  return { file, rank }
}

function formatMove(move: Move) {
  if (move.notation) return move.notation
  return `${positionToSquare(move.from)}-${positionToSquare(move.to)}`
}

function cloneBoard(board: ChessBoard): ChessBoard {
  return board.map((rank) => rank.map((piece) => (piece ? { ...piece } : null)))
}

function boardAtPly(
  currentBoard: ChessBoard,
  moveHistory: Move[],
  targetPly: number
) {
  const board = cloneBoard(currentBoard)
  const clampedPly = Math.max(0, Math.min(moveHistory.length, targetPly))

  for (let ply = moveHistory.length - 1; ply >= clampedPly; ply -= 1) {
    const move = moveHistory[ply]
    const from = move.from
    const to = move.to

    board[from.rank][from.file] = { ...move.piece }
    board[to.rank][to.file] = move.capturedPiece
      ? { ...move.capturedPiece }
      : null
  }

  return board
}

function buildMoveRows(moveHistory: Move[]): MoveRow[] {
  const rows: MoveRow[] = []
  for (let i = 0; i < moveHistory.length; i += 2) {
    const whiteMove = moveHistory[i]
    const blackMove = moveHistory[i + 1]
    rows.push({
      turn: Math.floor(i / 2) + 1,
      white: whiteMove ? formatMove(whiteMove) : '',
      black: blackMove ? formatMove(blackMove) : '',
      whitePly: i + 1,
      blackPly: i + 2,
    })
  }
  return rows
}

function getGameEndReason(
  state: GameState,
  timedOutColor: ChessColor | null,
  localHint: GameEndReason | null
): GameEndReason | null {
  switch (state.gameStatus) {
    case 'checkmate':
      return 'checkmate'
    case 'stalemate':
      return 'stalemate'
    case 'draw':
      return 'draw'
    case 'aborted':
      return 'abort'
    case 'resigned':
      if (localHint === 'abandonment') return 'abandonment'
      if (localHint === 'timeout' || timedOutColor) return 'timeout'
      return 'resignation'
    default:
      return null
  }
}

function getEndTitle(reason: GameEndReason | null) {
  if (!reason) return 'Game over'
  if (reason === 'checkmate') return 'Checkmate'
  if (reason === 'stalemate') return 'Stalemate'
  if (reason === 'draw') return 'Draw'
  if (reason === 'resignation') return 'Resignation'
  if (reason === 'abort') return 'Game aborted'
  if (reason === 'timeout') return 'Time out'
  return 'Game abandoned'
}

function getEndDescription(reason: GameEndReason | null) {
  if (!reason) return 'This match has finished.'
  if (reason === 'checkmate') return 'The game ended by checkmate.'
  if (reason === 'stalemate')
    return 'No legal moves remained and the game is drawn.'
  if (reason === 'draw')
    return 'Both sides agreed to a draw or reached a drawn state.'
  if (reason === 'resignation') return 'One player resigned.'
  if (reason === 'abort') return 'The game was aborted before meaningful play.'
  if (reason === 'timeout') return 'A player ran out of time.'
  return 'A player abandoned the game.'
}

function getStatusLine(state: GameState): string {
  if (state.gameStatus === 'pending') {
    return 'Waiting for both players to join.'
  }

  if (state.gameStatus === 'playing') {
    return `Turn: ${state.currentPlayer}`
  }

  if (state.gameStatus === 'check') {
    return `${state.currentPlayer} is in check.`
  }

  if (state.gameStatus === 'checkmate') {
    return 'Checkmate. The game is over.'
  }

  if (state.gameStatus === 'stalemate') {
    return 'Stalemate. No legal moves remain.'
  }

  if (state.gameStatus === 'draw') {
    return 'Draw agreed or drawn position reached.'
  }

  if (state.gameStatus === 'resigned') {
    return 'Game ended by resignation.'
  }

  if (state.gameStatus === 'aborted') {
    return 'Game was aborted.'
  }

  return `Status: ${state.gameStatus}`
}

export function MatchDesk({ matchId, initialSide }: MatchDeskProps) {
  const { authToken, isLoadingSession } = useAuth()

  const joinMatch = useMutation(api.matches.joinMatch)
  const submitMove = useMutation(api.matches.submitMove)
  const resign = useMutation(api.matches.resign)
  const offerDraw = useMutation(api.matches.offerDraw)
  const respondToDraw = useMutation(api.matches.respondToDraw)
  const abortGame = useMutation(api.matches.abortGame)
  const claimTimeout = useMutation(api.matches.claimTimeout)

  const match = useQuery(
    api.matches.getMatch,
    authToken ? { authToken, matchId } : 'skip'
  )

  const role: DeskRole = match?.role ?? initialSide ?? 'spectator'

  const [replayPly, setReplayPly] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(Date.now())
  const [snapshotAtMs, setSnapshotAtMs] = useState(Date.now())
  const [actionError, setActionError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [gameEndDismissedKey, setGameEndDismissedKey] = useState<string | null>(
    null
  )
  const [localEndHint, setLocalEndHint] = useState<GameEndReason | null>(null)
  const moveHistoryRef = useRef<HTMLDivElement | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<{
    source: string
    target: string
    options: PromotionChoice[]
  } | null>(null)

  const isActive = match ? isActiveGameStatus(match.state.gameStatus) : false

  useEffect(() => {
    if (!match) return
    setSnapshotAtMs(Date.now())
  }, [match])

  useEffect(() => {
    if (!isActive || !match?.state.clocks) return
    const timer = Demo.every(250, () => setNowMs(Date.now()))
    return timer
  }, [isActive, match?.state.clocks])

  useEffect(() => {
    if (!match) return
    const hasOpenSeat =
      match.seatAvailability.whiteOpen || match.seatAvailability.blackOpen
    if (role === 'spectator' && hasOpenSeat) {
      setShowJoinModal(true)
    }
  }, [match, role])

  const liveState = useMemo(() => {
    if (!match) return null
    const baseState = match.state
    if (!isActive || !baseState.clocks) return baseState

    const elapsed = Math.max(0, nowMs - snapshotAtMs)
    if (elapsed <= 0) return baseState

    if (baseState.currentPlayer === 'white') {
      return {
        ...baseState,
        clocks: {
          ...baseState.clocks,
          whiteMs: Math.max(0, baseState.clocks.whiteMs - elapsed),
        },
      }
    }

    return {
      ...baseState,
      clocks: {
        ...baseState.clocks,
        blackMs: Math.max(0, baseState.clocks.blackMs - elapsed),
      },
    }
  }, [match, isActive, nowMs, snapshotAtMs])

  const activePly = match?.state.moveHistory.length ?? 0
  const inReplay = replayPly !== null
  const shownPly = replayPly ?? activePly

  const shownBoard = useMemo(() => {
    if (!liveState) return null
    if (!inReplay) return liveState.board
    return boardAtPly(liveState.board, liveState.moveHistory, shownPly)
  }, [liveState, inReplay, shownPly])

  const legalMovesResponse = useQuery(
    api.matches.getLegalMoves,
    authToken && isPlayerRole(role) && !inReplay
      ? { authToken, matchId }
      : 'skip'
  )

  const legalMoveSet = useMemo(() => {
    const set = new Set<string>()
    for (const move of legalMovesResponse?.legalMoves ?? []) {
      set.add(`${positionToSquare(move.from)}${positionToSquare(move.to)}`)
    }
    return set
  }, [legalMovesResponse])

  const orientation: 'white' | 'black' =
    role === 'white' || role === 'black'
      ? role
      : initialSide === 'black'
        ? 'black'
        : 'white'

  const isMyTurn =
    !!liveState && isPlayerRole(role) && liveState.currentPlayer === role

  const timedOutColor: ChessColor | null =
    liveState?.clocks && isActive
      ? liveState.currentPlayer === 'white' && liveState.clocks.whiteMs <= 0
        ? 'white'
        : liveState.currentPlayer === 'black' && liveState.clocks.blackMs <= 0
          ? 'black'
          : null
      : null

  const canClaimTimeout =
    isPlayerRole(role) &&
    isActive &&
    !!timedOutColor &&
    role !== timedOutColor &&
    !inReplay

  const moveRows = useMemo(
    () => buildMoveRows(liveState?.moveHistory ?? []),
    [liveState?.moveHistory]
  )

  useEffect(() => {
    if (!moveHistoryRef.current || inReplay) return
    moveHistoryRef.current.scrollTop = moveHistoryRef.current.scrollHeight
  }, [moveRows.length, inReplay])

  const gameEndReason = useMemo(() => {
    if (!liveState) return null
    return getGameEndReason(liveState, timedOutColor, localEndHint)
  }, [liveState, timedOutColor, localEndHint])

  const gameEndKey = liveState
    ? `${match?.updatedAt ?? 0}:${liveState.gameStatus}`
    : null
  const showGameEndModal =
    !!gameEndReason && !!gameEndKey && gameEndKey !== gameEndDismissedKey

  const pendingDrawFromOpponent =
    !!match &&
    isPlayerRole(role) &&
    !!match.drawOfferedBy &&
    match.drawOfferedBy !== role &&
    isActive

  const pendingDrawByMe =
    !!match &&
    isPlayerRole(role) &&
    !!match.drawOfferedBy &&
    match.drawOfferedBy === role &&
    isActive

  if (isLoadingSession || (authToken && match === undefined)) {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
        Loading match...
      </div>
    )
  }

  if (!authToken) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
        Sign in to view and play this match.
      </div>
    )
  }

  if (!match || !liveState || !shownBoard) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
        Match not found or unavailable.
      </div>
    )
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500">
                Match {match.matchId.slice(0, 8)}
              </p>
              <p className="text-sm text-zinc-300">
                {match.players.white ?? 'White seat open'} vs{' '}
                {match.players.black ?? 'Black seat open'}
              </p>
            </div>
            <span
              className={[
                'rounded px-2 py-1 text-xs font-medium',
                inReplay
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-300',
              ].join(' ')}
            >
              {inReplay ? `Replay ${shownPly}/${activePly}` : 'Live'}
            </span>
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-black/20 p-2">
            <ChessboardJs
              board={shownBoard}
              orientation={orientation}
              draggable={
                isPlayerRole(role) && isMyTurn && !inReplay && isActive
              }
              legalMovesUci={legalMoveSet}
              onDropMove={async (source, target) => {
                if (!isPlayerRole(role) || !isMyTurn || inReplay || isBusy)
                  return

                const from = squareToPosition(source)
                const to = squareToPosition(target)
                const promotionOptions = getPromotionOptions(
                  legalMovesResponse?.legalMoves ?? [],
                  from,
                  to
                )

                if (promotionOptions.length > 0) {
                  setPendingPromotion({
                    source,
                    target,
                    options: promotionOptions,
                  })
                  return
                }

                await submitDeskMove(from, to)
              }}
            />
          </div>
          {liveState.gameStatus === 'check' ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>
                  <strong className="font-semibold">Check:</strong>{' '}
                  {liveState.currentPlayer} must respond.
                </span>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                White
              </p>
              <p className="text-lg font-semibold text-zinc-100">
                {formatClock(liveState.clocks?.whiteMs)}
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                Black
              </p>
              <p className="text-lg font-semibold text-zinc-100">
                {formatClock(liveState.clocks?.blackMs)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!isPlayerRole(role) || !isActive || inReplay || isBusy}
              onClick={async () => {
                setActionError('')
                setIsBusy(true)
                try {
                  await resign({ authToken, matchId })
                  setLocalEndHint('resignation')
                } catch (error) {
                  setActionError(
                    error instanceof Error ? error.message : 'Failed to resign'
                  )
                } finally {
                  setIsBusy(false)
                }
              }}
            >
              <Flag className="h-4 w-4" />
              Resign
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={
                !isPlayerRole(role) ||
                !isActive ||
                inReplay ||
                isBusy ||
                !!match.drawOfferedBy
              }
              onClick={async () => {
                setActionError('')
                setIsBusy(true)
                try {
                  await offerDraw({ authToken, matchId })
                } catch (error) {
                  setActionError(
                    error instanceof Error
                      ? error.message
                      : 'Failed to offer draw'
                  )
                } finally {
                  setIsBusy(false)
                }
              }}
            >
              <Hand className="h-4 w-4" />
              Offer Draw
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={
                !isPlayerRole(role) || !match.canAbort || inReplay || isBusy
              }
              onClick={async () => {
                setActionError('')
                setIsBusy(true)
                try {
                  await abortGame({ authToken, matchId })
                  setLocalEndHint('abort')
                } catch (error) {
                  setActionError(
                    error instanceof Error
                      ? error.message
                      : 'Failed to abort game'
                  )
                } finally {
                  setIsBusy(false)
                }
              }}
            >
              <XCircle className="h-4 w-4" />
              Abort
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={!canClaimTimeout || isBusy}
              onClick={async () => {
                setActionError('')
                setIsBusy(true)
                try {
                  await claimTimeout({ authToken, matchId })
                  setLocalEndHint('timeout')
                } catch (error) {
                  setActionError(
                    error instanceof Error
                      ? error.message
                      : 'Failed to claim timeout'
                  )
                } finally {
                  setIsBusy(false)
                }
              }}
            >
              <Clock className="h-4 w-4" />
              Claim Timeout
            </Button>

            {role === 'spectator' &&
            (match.seatAvailability.whiteOpen ||
              match.seatAvailability.blackOpen) ? (
              <Button
                size="sm"
                className="bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
                onClick={() => setShowJoinModal(true)}
              >
                <Play className="h-4 w-4" />
                Join Game
              </Button>
            ) : null}
          </div>

          {pendingDrawFromOpponent ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="text-sm text-amber-200">
                Your opponent offered a draw.
              </p>
              <div className="mt-2 flex gap-2">
                <Button
                  size="sm"
                  className="bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
                  disabled={isBusy}
                  onClick={async () => {
                    setActionError('')
                    setIsBusy(true)
                    try {
                      await respondToDraw({ authToken, matchId, accept: true })
                    } catch (error) {
                      setActionError(
                        error instanceof Error
                          ? error.message
                          : 'Failed to accept draw offer'
                      )
                    } finally {
                      setIsBusy(false)
                    }
                  }}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isBusy}
                  onClick={async () => {
                    setActionError('')
                    setIsBusy(true)
                    try {
                      await respondToDraw({ authToken, matchId, accept: false })
                    } catch (error) {
                      setActionError(
                        error instanceof Error
                          ? error.message
                          : 'Failed to decline draw offer'
                      )
                    } finally {
                      setIsBusy(false)
                    }
                  }}
                >
                  Decline
                </Button>
              </div>
            </div>
          ) : null}

          {pendingDrawByMe ? (
            <p className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-sm text-zinc-300">
              Draw offer sent. Waiting for opponent response.
            </p>
          ) : null}

          {actionError ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {actionError}
            </p>
          ) : null}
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
              <p className="p-3 text-sm text-zinc-500">No moves yet.</p>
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

          <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-zinc-400">
            {isPlayerRole(role) ? (
              <p>
                You are playing as{' '}
                <span className="font-medium text-zinc-200">{role}</span>.
              </p>
            ) : (
              <p>You are spectating this match.</p>
            )}
            <p className="mt-1 text-zinc-500">{getStatusLine(liveState)}</p>
          </div>
        </aside>
      </div>

      <Modal
        open={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        title="Join Match"
        description="Choose a side to take a seat"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={!match.seatAvailability.whiteOpen || isBusy}
              onClick={async () => {
                setActionError('')
                setIsBusy(true)
                try {
                  await joinMatch({ authToken, matchId, side: 'white' })
                  setShowJoinModal(false)
                } catch (error) {
                  setActionError(
                    error instanceof Error
                      ? error.message
                      : 'Failed to join white seat'
                  )
                } finally {
                  setIsBusy(false)
                }
              }}
            >
              Join White
            </Button>

            <Button
              variant="outline"
              disabled={!match.seatAvailability.blackOpen || isBusy}
              onClick={async () => {
                setActionError('')
                setIsBusy(true)
                try {
                  await joinMatch({ authToken, matchId, side: 'black' })
                  setShowJoinModal(false)
                } catch (error) {
                  setActionError(
                    error instanceof Error
                      ? error.message
                      : 'Failed to join black seat'
                  )
                } finally {
                  setIsBusy(false)
                }
              }}
            >
              Join Black
            </Button>
          </div>

          <Button
            variant="ghost"
            className="w-full"
            onClick={() => setShowJoinModal(false)}
          >
            Continue spectating
          </Button>
        </div>
      </Modal>

      <Modal
        open={showGameEndModal}
        onClose={() => {
          if (gameEndKey) setGameEndDismissedKey(gameEndKey)
        }}
        title={getEndTitle(gameEndReason)}
        description={getEndDescription(gameEndReason)}
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-3">
            <div className="flex items-center gap-2 text-zinc-200">
              {gameEndReason === 'checkmate' ? (
                <Trophy className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-300" />
              )}
              <span className="text-sm">
                Final status: {liveState.gameStatus}
              </span>
            </div>
          </div>

          <Button
            className="w-full bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
            onClick={() => {
              if (gameEndKey) setGameEndDismissedKey(gameEndKey)
            }}
          >
            Close
          </Button>
        </div>
      </Modal>

      <Modal
        open={!!pendingPromotion}
        onClose={() => setPendingPromotion(null)}
        title="Choose Promotion"
        description="Select a piece for pawn promotion"
      >
        <div className="grid grid-cols-2 gap-2">
          {(pendingPromotion?.options ?? []).map((piece) => (
            <Button
              key={piece}
              variant="outline"
              disabled={isBusy}
              onClick={async () => {
                if (!pendingPromotion) return
                await submitDeskMove(
                  squareToPosition(pendingPromotion.source),
                  squareToPosition(pendingPromotion.target),
                  piece
                )
                setPendingPromotion(null)
              }}
            >
              {formatPromotionLabel(piece)}
            </Button>
          ))}
        </div>
      </Modal>
    </>
  )

  async function submitDeskMove(
    from: Position,
    to: Position,
    promotion?: PromotionChoice
  ) {
    if (!authToken) return

    setActionError('')
    setIsBusy(true)
    try {
      await submitMove({
        authToken,
        matchId,
        move: {
          from,
          to,
          promotion,
        },
      })
      setReplayPly(null)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Failed to submit move'
      )
    } finally {
      setIsBusy(false)
    }
  }
}

function getPromotionOptions(
  legalMoves: MoveInput[],
  from: Position,
  to: Position
): PromotionChoice[] {
  const options = new Set<PromotionChoice>()
  for (const move of legalMoves) {
    if (
      move.from.file === from.file &&
      move.from.rank === from.rank &&
      move.to.file === to.file &&
      move.to.rank === to.rank &&
      move.promotion
    ) {
      options.add(move.promotion)
    }
  }
  return Array.from(options)
}

function formatPromotionLabel(piece: PromotionChoice) {
  return `${piece[0].toUpperCase()}${piece.slice(1)}`
}
