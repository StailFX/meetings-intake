import { useEffect } from 'react'

const description = 'Реплика находит поручения, исполнителей и сроки в записи или тексте встречи. Сверяйте задачи с цитатами и следите за выполнением на доске команды.'

function restore(node: Element, attribute: string, value: string | null) {
  if (value === null) node.removeAttribute(attribute)
  else node.setAttribute(attribute, value)
}

export function useGuestMetadata() {
  useEffect(() => {
    const root = document.documentElement
    const language = root.getAttribute('lang')
    const existing = document.head.querySelector<HTMLMetaElement>('meta[name="description" i]')
    const meta = existing ?? document.createElement('meta')
    const previous = meta.getAttribute('content')
    root.lang = 'ru'
    meta.content = description
    if (!existing) {
      meta.name = 'description'
      document.head.append(meta)
    }
    return () => {
      // The next Fire.app route may already have supplied its own values.
      if (root.lang === 'ru') restore(root, 'lang', language)
      if (meta.content !== description) return
      if (existing) restore(meta, 'content', previous)
      else meta.remove()
    }
  }, [])
}
