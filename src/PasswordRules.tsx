import styled from '@emotion/styled'
import { resolveTheme } from './theme'

const rules = [
  { label: '10+ символов', test: (value: string) => Array.from(value).length >= 10 },
  { label: 'Заглавная буква', test: (value: string) => /\p{Uppercase}/u.test(value) },
  { label: 'Строчная буква', test: (value: string) => /\p{Lowercase}/u.test(value) },
  { label: 'Цифра', test: (value: string) => /\p{Nd}/u.test(value) },
  { label: 'Спецсимвол', test: (value: string) => /[\p{P}\p{S}]/u.test(value) },
]

export function passwordError(value: string) {
  const missing = rules.filter(rule => !rule.test(value))
  return missing.length ? 'Требования к паролю: ' + missing.map(rule => rule.label.toLowerCase()).join(', ') + '.' : ''
}

const Checklist = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  color: ${({ theme }) => resolveTheme(theme).muted};
  line-height: 1.5;
  [data-password-rule=met] { color: ${({ theme }) => resolveTheme(theme).pine}; }
  [data-password-rule] { white-space: nowrap; }
`

export function PasswordRules({ value, invite }: { value: string; invite?: boolean }) {
  return <Checklist>
    {invite && <span style={{ width: '100%' }}>Только для нового аккаунта</span>}
    {rules.map(({ label, test }) => {
      const met = test(value)
      return <span key={label} data-password-rule={met ? 'met' : 'missing'}>
        <span aria-label={met ? 'Выполнено' : 'Требуется'} role="img">{met ? '✓' : '○'}</span> {label}
      </span>
    })}
  </Checklist>
}
