'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useMutation } from 'convex/react'

import { useAuth } from '@/components/auth/auth-provider'
import { Button } from '@/components/ui/button'
import { api } from '@chess/convex'
import type { GameVariant } from '@chess/shared'

const variants: { id: GameVariant; name: string; description: string }[] = [
  { id: 'classic', name: 'Classic', description: 'Standard chess rules' },
  { id: 'antiChess', name: 'Antichess', description: 'Lose all pieces to win' },
  { id: 'aiChess', name: 'AI Chess', description: 'Play against AI models' },
  { id: 'inbalanceChess', name: 'Inbalance', description: 'Randomized armies' },
  { id: 'blindChess', name: 'Blind Chess', description: 'Limited visibility' },
]

const timeControls = [
  {
    label: '1+0',
    name: 'Bullet',
    whiteMs: 60000,
    blackMs: 60000,
    incrementMs: 0,
  },
  {
    label: '3+2',
    name: 'Blitz',
    whiteMs: 180000,
    blackMs: 180000,
    incrementMs: 2000,
  },
  {
    label: '5+3',
    name: 'Blitz',
    whiteMs: 300000,
    blackMs: 300000,
    incrementMs: 3000,
  },
  {
    label: '10+0',
    name: 'Rapid',
    whiteMs: 600000,
    blackMs: 600000,
    incrementMs: 0,
  },
  {
    label: '15+10',
    name: 'Rapid',
    whiteMs: 900000,
    blackMs: 900000,
    incrementMs: 10000,
  },
  {
    label: '30+0',
    name: 'Classical',
    whiteMs: 1800000,
    blackMs: 1800000,
    incrementMs: 0,
  },
]

export default function PlayPage() {
  const router = useRouter()
  const { authToken } = useAuth()
  const createMatch = useMutation(api.matches.createMatch)
  const [variant, setVariant] = useState<GameVariant>('classic')
  const [timeControl, setTimeControl] = useState(timeControls[1])
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
        <h2 className="mb-4 text-sm font-medium text-zinc-400">Game Mode</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariant(v.id)}
              className={[
                'rounded-lg border p-3 text-left transition-all duration-200',
                variant === v.id
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]',
              ].join(' ')}
            >
              <p
                className={[
                  'text-sm font-medium',
                  variant === v.id ? 'text-emerald-400' : 'text-zinc-200',
                ].join(' ')}
              >
                {v.name}
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">{v.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
        <h2 className="mb-4 text-sm font-medium text-zinc-400">Time Control</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {timeControls.map((tc) => (
            <button
              key={tc.label}
              type="button"
              onClick={() => setTimeControl(tc)}
              className={[
                'rounded-lg border p-2.5 text-center transition-all duration-200',
                timeControl.label === tc.label
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]',
              ].join(' ')}
            >
              <p
                className={[
                  'text-sm font-semibold',
                  timeControl.label === tc.label
                    ? 'text-emerald-400'
                    : 'text-zinc-200',
                ].join(' ')}
              >
                {tc.label}
              </p>
              <p className="text-[10px] text-zinc-500">{tc.name}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="space-y-3">
        <Button
          className="w-full bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
          disabled={isBusy || !authToken}
          onClick={async () => {
            if (!authToken) {
              setError('Sign in required')
              return
            }

            setIsBusy(true)
            setError('')

            try {
              const created = await createMatch({
                authToken,
                variant,
                clocks: {
                  whiteMs: timeControl.whiteMs,
                  blackMs: timeControl.blackMs,
                  incrementMs: timeControl.incrementMs,
                },
              })
              router.push(`/match/${created.matchId}`)
            } catch (createError) {
              setError(
                createError instanceof Error
                  ? createError.message
                  : 'Failed to create match'
              )
            } finally {
              setIsBusy(false)
            }
          }}
        >
          {isBusy ? 'Creating...' : 'Create Game'}
        </Button>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <p className="text-center text-xs text-zinc-500">
          Or use the lobby to join an existing match
        </p>
      </div>
    </div>
  )
}
