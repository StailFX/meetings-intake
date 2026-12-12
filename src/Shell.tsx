import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import MeetingImportScreen from './MeetingImportScreen'
import AgendaScreen from './AgendaScreen'
import { createApiServices } from './apiClient'
import { RemoteSlot } from './RemoteSlot'
import { SourcesScreen } from './SourcesScreen'
import shellStyles from './shell.css?inline'
import { createSandboxServices } from './sandboxServices'
import {
  sandbox,
  brojsHost,
  boardVersion,
  protocolVersion,
  followupVersion,
  boardModuleUrl,
  remoteModuleUrl,
  DEFAULT_BOARD_VERSION,
  DEFAULT_REMOTE_VERSION,
  SERVER_WORKSPACE,
  readRoute,
  routeHref,
  resolveApiBaseUrl,
  useHashRouting,
} from './releaseRuntime'

type SectionKey = 'meetings' | 'protocol' | 'board' | 'followup' | 'agenda' | 'sources'

type ParsedRoute =
  | { section: 'meetings'; meetingId?: string; route: string }
  | { section: 'protocol'; route: string }
  | { section: 'board'; route: string }
  | { section: 'followup'; route: string }
  | { section: 'agenda'; id?: string; route: string }
  | { section: 'sources'; meetingId?: string; segmentId?: string; route: string }

const NAV_ITEMS: { key: SectionKey; label: string; shortLabel: string; href: string; icon: string }[] = [
  { key: 'meetings', label: 'Встречи', shortLabel: 'Встречи', href: '/meetings', icon: 'M3 5h18v15H3z M7 3v4m10-4v4M3 10h18' },
  {
    key: 'protocol',
    label: 'Протокол',
    shortLabel: 'Протокол',
    href: '/protocols',
    icon: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7m-7 4h5',
  },
  {
    key: 'board',
    label: 'Доска поручений',
    shortLabel: 'Доска',
    href: '/board',
    icon: 'M3 5h18v14H3z M9 5v14m6-14v14',
  },
  {
    key: 'followup',
    label: 'Сводка',
    shortLabel: 'Сводка',
    href: '/followup',
    icon: 'M4 4v16h17 M8 16v-5m5 5V7m5 9v-8',
  },
  {
    key: 'agenda',
    label: 'Повестка',
    shortLabel: 'Повестка',
    href: '/agendas',
    icon: 'M4 5h16v15H4z M8 3v4m8-4v4M7 11h10m-10 4h7',
  },
  {
    key: 'sources',
    label: 'Реплики',
    shortLabel: 'Реплики',
    href: '/sources',
    icon: 'M3 12h2m2-4v8m4-13v19m4-17v14m4-11v8m2-4h1',
  },
]

const SUBTITLES: Record<SectionKey, string> = {
  meetings: 'Импорт встреч',
  protocol: 'Разбор встречи',
  board: 'Командная доска',
  followup: 'Сроки и вопросы',
  agenda: 'Повестка следующей встречи',
  sources: 'Исходные реплики',
}

const ROLE_KEY = 'replica.shell.actor.v1'
const DEFAULT_ROLES = ['Редактор', 'Анна', 'Олег']

function decodePart(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'
  const meeting = /^\/meetings(?:\/([^/]+))?$/.exec(clean)
  if (meeting) return { section: 'meetings', meetingId: meeting[1] && decodePart(meeting[1]), route: clean }
  if (clean === '/' || clean === '/protocols' || clean.startsWith('/protocols/')) {
    return { section: 'protocol', route: clean === '/' ? '/protocols' : clean }
  }
  if (clean === '/board' || clean.startsWith('/board/')) {
    return { section: 'board', route: clean }
  }
  if (clean === '/followup' || clean.startsWith('/followup/')) {
    return { section: 'followup', route: clean }
  }
  const agendaMatch = /^\/agendas(?:\/([^/]+))?$/.exec(clean)
  if (agendaMatch) {
    return { section: 'agenda', id: agendaMatch[1] ? decodePart(agendaMatch[1]) : undefined, route: clean }
  }
  const sourceSegMatch = /^\/sources\/([^/]+)\/segments\/([^/]+)$/.exec(clean)
  if (sourceSegMatch) {
    return {
      section: 'sources',
      meetingId: decodePart(sourceSegMatch[1]),
      segmentId: decodePart(sourceSegMatch[2]),
      route: clean,
    }
  }
  const sourceMeetingMatch = /^\/sources\/([^/]+)$/.exec(clean)
  if (sourceMeetingMatch) {
    return {
      section: 'sources',
      meetingId: decodePart(sourceMeetingMatch[1]),
      route: clean,
    }
  }
  if (clean === '/sources') {
    return { section: 'sources', route: clean }
  }
  return { section: 'protocol', route: '/protocols' }
}

function NavIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}

export default function Shell() {
  const [locationPath, setLocationPath] = useState(() => readRoute())
  const [actor, setActor] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ROLE_KEY) || 'Анна'
    } catch {
      return 'Анна'
    }
  })
  const [roles, setRoles] = useState<string[]>(DEFAULT_ROLES)
  const [toast, setToast] = useState('')
  const [seeding, setSeeding] = useState(false)
  const actorRef = useRef(actor)
  actorRef.current = actor

  const apiBaseUrl = resolveApiBaseUrl()
  const hashMode = useHashRouting()
  const useCdnRemotes = brojsHost || sandbox
  const services = useMemo(
    () => (sandbox ? createSandboxServices() : createApiServices(() => actorRef.current, apiBaseUrl)),
    [apiBaseUrl],
  )

  const showToast = useCallback((text: string) => {
    setToast(text)
    window.setTimeout(() => setToast((cur) => (cur === text ? '' : cur)), 2800)
  }, [])

  const navigate = useCallback((nextPath: string) => {
    const url = new URL(nextPath, window.location.origin)
    if (hashMode) {
      window.history.pushState(null, '', routeHref(url.pathname + url.search))
      setLocationPath(url.pathname + url.search)
      window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }
    if (url.pathname + url.search !== window.location.pathname + window.location.search) {
      window.history.pushState(null, '', url.pathname + url.search)
    }
    setLocationPath(url.pathname + url.search)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [hashMode])

  useEffect(() => {
    const onPopState = () => setLocationPath(readRoute())
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [])

  const refreshRoles = useCallback(() => {
    void services
      .listMeetings()
      .then((meetings) => {
        const names = new Set(DEFAULT_ROLES)
        for (const m of meetings) {
          for (const p of m.participants) {
            if (p.trim()) names.add(p.trim())
          }
        }
        setRoles(Array.from(names))
      })
      .catch(() => {})
  }, [services])

  useEffect(() => {
    refreshRoles()
    const unsub = services.subscribe('run', refreshRoles)
    return () => unsub()
  }, [refreshRoles, services])

  function changeActor(next: string) {
    setActor(next)
    try {
      sessionStorage.setItem(ROLE_KEY, next)
    } catch {
      /* ignore storage restrictions */
    }
  }

  async function handleSeedDemo() {
    setSeeding(true)
    try {
      await services.seedDemo()
      refreshRoles()
      showToast('Примеры встреч и поручений добавлены.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось загрузить примеры.')
    } finally {
      setSeeding(false)
    }
  }

  const currentUrl = new URL(locationPath, location.origin)
  const parsed = parseRoute(currentUrl.pathname)
  const activeNavRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const current = NAV_ITEMS.find((item) => item.key === parsed.section)
    document.title = current ? `${current.label} · Реплика` : 'Реплика'
    activeNavRef.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' })
  }, [parsed.section])

  function onNavClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(href)
  }

  const brandHome = '/meetings'
  const moduleUrls = {
    protocol: useCdnRemotes
      ? remoteModuleUrl('protocol', protocolVersion, DEFAULT_REMOTE_VERSION)
      : import.meta.env.VITE_PROTOCOL_MODULE_URL || '/modules/protocol/index.js',
    board: useCdnRemotes
      ? boardModuleUrl(boardVersion, DEFAULT_BOARD_VERSION)
      : import.meta.env.VITE_BOARD_MODULE_URL || '/modules/board/index.js',
    followup: useCdnRemotes
      ? remoteModuleUrl('followup', followupVersion, DEFAULT_REMOTE_VERSION)
      : import.meta.env.VITE_FOLLOWUP_MODULE_URL || '/modules/followup/index.js',
  }

  return (
    <div className="rs-shell">
      <style>{shellStyles}</style>
      <aside className="rs-side" aria-label="Навигация Реплики">
        <div className="rs-side-inner">
          <div className="rs-brand-row">
            <a
              className="rs-brand"
              href={routeHref(brandHome)}
              onClick={(e) => onNavClick(e, brandHome)}
            >
              <span className="rs-logo" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              Реплика
            </a>
            <label className="rs-mobile-role">
              <span>Роль</span>
              <select
                aria-label="Участник (мобильный)"
                value={actor}
                onChange={(e) => changeActor(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rs-space">Рабочее пространство</div>
          <nav className="rs-nav-list" aria-label="Разделы">
            {NAV_ITEMS.map((item) => {
              const active = parsed.section === item.key
              return (
                <a
                  key={item.key}
                  ref={active ? activeNavRef : undefined}
                  href={routeHref(item.href)}
                  className={`rs-nav-item${active ? ' rs-nav-on' : ''}`}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => onNavClick(e, item.href)}
                >
                  <NavIcon path={item.icon} />
                  <span className="rs-nav-full">{item.label}</span>
                  <span className="rs-nav-short" aria-hidden="true">{item.shortLabel}</span>
                </a>
              )
            })}
          </nav>

          <div className="rs-side-foot">
            <button
              type="button"
              className="rs-seed-side"
              disabled={seeding}
              hidden={sandbox}
              onClick={() => void handleSeedDemo()}
            >
              {seeding ? 'Загружаем…' : 'Загрузить примеры'}
            </button>
            <span className="rs-live-status">
              <i className="rs-live-dot" aria-hidden="true" />
              <span>{sandbox ? 'Локальный режим' : 'Рабочее пространство'}</span>
            </span>
          </div>
        </div>
      </aside>

      <div className="rs-right">
        <header className="rs-top">
          <div className="rs-crumb">
            <span className="rs-crumb-root">Команда</span>
            <span className="rs-crumb-sep" aria-hidden="true">/</span>
            <strong>{SUBTITLES[parsed.section]}</strong>
          </div>
          <div className="rs-top-controls">
            <span className="rs-avatar" aria-hidden="true">
              {actor.trim().slice(0, 1).toUpperCase() || 'Р'}
            </span>
            <label className="rs-role">
              <span>Участник</span>
              <select
                aria-label="Участник"
                value={actor}
                onChange={(e) => changeActor(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        <main className="rs-main">
          {sandbox && <aside className="rs-card rs-sandbox-banner" aria-label="Локальный режим">
            <strong>Локальный режим</strong>
            <p>Локальный режим — данные сохраняются только в этом браузере.</p>
            <a className="rs-link-btn" href={SERVER_WORKSPACE} target="_blank" rel="noreferrer">Перейти в общее пространство</a>
          </aside>}
          <div key={parsed.section} className="rs-stage">
          {parsed.section === 'meetings' && <MeetingImportScreen embedded shared={!sandbox} meetingId={parsed.meetingId} navigate={navigate} />}
          {parsed.section === 'protocol' && sandbox && <section className="rs-card rs-sandbox-protocol">
            <h1>Протокол встречи</h1>
            <p className="rs-muted">Автоматический разбор протокола доступен в общем пространстве команды.</p>
            <div className="rs-row-actions">
              <a className="rs-btn" href={SERVER_WORKSPACE + '/protocols'} target="_blank" rel="noreferrer">Перейти в общее пространство</a>
              <button type="button" className="rs-btn rs-btn-alt" onClick={() => navigate('/meetings')}>Импортировать встречу</button>
            </div>
          </section>}
          {parsed.section === 'protocol' && !sandbox && (
            <RemoteSlot
              url={moduleUrls.protocol}
              title="Протокол встречи"
              mountKey={`protocol:${parsed.route}`}
              context={{
                basePath: hashMode ? routeHref('') : '/',
                route: parsed.route,
                apiBaseUrl,
                sandbox: Boolean(sandbox),
                embedded: true,
                navigate,
                onChanged: services.notify,
                services,
              }}
            />
          )}

          {parsed.section === 'board' && (
            <RemoteSlot
              url={moduleUrls.board}
              title="Доска поручений"
              mountKey={`board:${parsed.route}:${actor}`}
              context={{
                basePath: hashMode ? routeHref('') : '/',
                route: parsed.route,
                actor,
                apiBaseUrl,
                sandbox: Boolean(sandbox),
                embedded: true,
                navigate,
                services,
              }}
            />
          )}

          {parsed.section === 'followup' && (
            <RemoteSlot
              url={moduleUrls.followup}
              title="Сводка"
              mountKey="followup"
              context={{
                basePath: hashMode ? routeHref('') : '/',
                apiBaseUrl,
                sandbox: Boolean(sandbox),
                embedded: true,
                navigate,
                services,
              }}
            />
          )}

          {parsed.section === 'agenda' && (
            <AgendaScreen
              id={parsed.id}
              host={{
                embedded: true,
                navigate,
                services,
              }}
            />
          )}

          {parsed.section === 'sources' && (
            <SourcesScreen
              meetingId={parsed.meetingId}
              segmentId={parsed.segmentId}
              search={currentUrl.search}
              services={services}
              navigate={navigate}
              onSeedDemo={handleSeedDemo}
            />
          )}
          </div>
        </main>
      </div>

      {toast && (
        <div role="status" className="rs-toast">
          {toast}
        </div>
      )}
    </div>
  )
}
