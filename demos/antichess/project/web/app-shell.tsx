'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo } from 'react'

import { useAuth } from '@/components/auth/auth-provider'
import { FriendRequestPopups } from '@/components/friends/friend-request-popups'
import { InvitePopups } from '@/components/invitations/invite-popups'

const links = [
  { href: '/', label: 'Home', icon: HomeIcon },
  { href: '/play', label: 'Play', icon: PlayIcon },
  { href: '/arena', label: 'Arena', icon: RobotIcon },
  { href: '/tournaments', label: 'Events', icon: TrophyIcon },
  { href: '/friends', label: 'Friends', icon: FriendsIcon },
  { href: '/profile', label: 'Profile', icon: UserIcon },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
]

function pageTitle(pathname: string): string {
  if (pathname.startsWith('/match/')) {
    return 'Game'
  }

  if (pathname === '/') {
    return 'Dashboard'
  }

  return links.find((link) => link.href === pathname)?.label ?? 'AntiChess'
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { isAuthenticated, isLoadingSession, user, signOut } = useAuth()

  useEffect(() => {
    if (isLoadingSession) {
      return
    }

    if (!isAuthenticated && !pathname.startsWith('/auth')) {
      router.replace('/auth')
      return
    }

    if (isAuthenticated && pathname.startsWith('/auth')) {
      router.replace('/')
    }
  }, [isAuthenticated, isLoadingSession, pathname, router])

  const profileLabel = useMemo(() => {
    const displayName = user?.displayName?.trim()
    if (!displayName) {
      return 'U'
    }

    return displayName.charAt(0).toUpperCase()
  }, [user?.displayName])

  if (pathname.startsWith('/auth')) {
    return (
      <div className="min-h-screen px-4 py-10 md:px-6">
        <main className="mx-auto w-full max-w-[1800px]">{children}</main>
      </div>
    )
  }

  if (isLoadingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-5 py-3 text-sm text-zinc-400">
          Restoring session...
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-16 border-r border-white/[0.06] bg-black/40 backdrop-blur-xl md:flex md:flex-col">
          <div className="flex flex-col items-center py-4">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-sm font-bold text-black transition-transform hover:scale-105"
            >
              ♞
            </Link>
          </div>

          <nav className="flex flex-1 flex-col items-center gap-1 px-2">
            {links.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== '/' && pathname.startsWith(link.href))

              const Icon = link.icon

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={[
                    'group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200',
                    active
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-200',
                  ].join(' ')}
                  title={link.label}
                >
                  <Icon className="h-5 w-5" />
                  {active && (
                    <span className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-r-full bg-emerald-400" />
                  )}
                </Link>
              )
            })}
          </nav>

          <div className="flex flex-col items-center gap-2 border-t border-white/[0.06] px-2 py-4">
            <Link
              href="/profile"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-violet-600/20 text-sm font-semibold text-violet-300 transition-transform hover:scale-105"
            >
              {profileLabel}
            </Link>
            <button
              type="button"
              className="text-[10px] text-zinc-500 transition-colors hover:text-zinc-300"
              onClick={signOut}
            >
              Sign out
            </button>
          </div>
        </aside>

        <div className="md:pl-16">
          <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-black/20 backdrop-blur-xl">
            <div className="mx-auto flex h-14 w-full max-w-[1800px] items-center justify-between px-4 md:px-6">
              <div className="flex items-center gap-3">
                <h1 className="text-base font-medium text-zinc-100">
                  {pageTitle(pathname)}
                </h1>
              </div>

              <nav className="flex items-center gap-1 md:hidden">
                {links.slice(0, 4).map((link) => {
                  const active =
                    pathname === link.href ||
                    (link.href !== '/' && pathname.startsWith(link.href))

                  const Icon = link.icon

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={[
                        'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                        active
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-200',
                      ].join(' ')}
                    >
                      <Icon className="h-5 w-5" />
                    </Link>
                  )
                })}
              </nav>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1800px] px-4 py-5 md:px-6 md:py-6">
            {children}
          </main>
        </div>
      </div>
      <FriendRequestPopups />
      <InvitePopups />
    </>
  )
}

function FriendsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
      />
    </svg>
  )
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
      />
    </svg>
  )
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
      />
    </svg>
  )
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 0 1 0 1.971l-11.54 6.347a1.125 1.125 0 0 1-1.667-.985V5.653Z"
      />
    </svg>
  )
}

function RobotIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
      />
    </svg>
  )
}

function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0 .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0 7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 0 0 2.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 0 1 2.916.52 6.003 6.003 0 0 1-5.395 4.972m0 0a6.726 6.726 0 0 1-2.749 1.35m0 0a6.772 6.772 0 0 1-3.044 0"
      />
    </svg>
  )
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
      />
    </svg>
  )
}
