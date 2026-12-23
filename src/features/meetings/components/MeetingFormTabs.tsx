import { FileDropzone, Tabs, TextArea } from '@replica/ui'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { AudioImport } from '../../../AudioImport'
import { participantNames } from '../../../participantNames'
import type { MeetingErrors, MeetingField } from '../model/types'

type Props = {
  source: 'text' | 'file' | 'audio'; setSource: (v: 'text' | 'file' | 'audio') => void
  busy: boolean; setBusy: (busy: boolean) => void; audioActive: boolean; setAudioActive: (active: boolean) => void
  title: string; meetingDate: string; timeZone: string; participants: string
  text: string; setText: (v: string) => void; file?: File; setFile: (f?: File) => void
  errors: MeetingErrors; setErrors: Dispatch<SetStateAction<MeetingErrors>>
  resumeJobId?: string; onResumeCleared?: () => void; onAudioJobChange?: () => void
  onImported?: (id: string) => void; onFieldChange: (field: MeetingField) => void; details: ReactNode
}

export function MeetingFormTabs(p: Props) {
  return (
    <Tabs<'text' | 'file' | 'audio'>
      className="ri-sources"
      aria-label="Ввод расшифровки"
      value={p.source}
      onChange={(v) => { p.setSource(v); p.onFieldChange('transcript') }}
      items={[
        {
          value: 'text',
          label: 'Текст',
          disabled: p.busy || p.audioActive,
          content: (
            <TextArea
              label="Расшифровка" minRows={7} placeholder={'Анна: Смету отправим к пятнице.\nОлег: Договор проверю завтра.'}
              value={p.text} error={p.errors.transcript} onValueChange={(v) => { p.setText(v); p.onFieldChange('transcript') }}
            />
          ),
        },
        {
          value: 'file',
          label: 'Файл',
          disabled: p.busy || p.audioActive,
          content: (
            <>
              <FileDropzone
                label="Файл расшифровки" disabled={p.busy} accept=".txt,.json,text/plain,application/json"
                hint="Поддерживаются текстовые расшифровки TXT и JSON"
                onFiles={([selected]) => { p.setFile(selected); p.onFieldChange('transcript') }}
                onReject={([issue]) => { p.setFile(undefined); p.onFieldChange('transcript'); p.setErrors((c) => ({ ...c, transcript: issue.message })) }}
              />
              {p.errors.transcript && <span role="alert">{p.errors.transcript}</span>}
              {p.file && <span className="ri-file-name">{p.file.name}</span>}
            </>
          ),
        },
        ...(p.onImported ? [{
          value: 'audio' as const,
          label: (
            <><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 7v2M6 3v10M10 5v6M14 7v2" /></svg>Аудио</>
          ),
          disabled: p.busy,
          content: (
            <AudioImport
              meeting={{ title: p.title.trim(), meetingDate: p.meetingDate, timeZone: p.timeZone.trim(), participants: participantNames(p.participants) }}
              resumeJobId={p.resumeJobId} onResumeCleared={p.onResumeCleared} onJobChange={p.onAudioJobChange}
              onSaved={p.onImported} onSaving={p.setBusy} onActive={p.setAudioActive}
            >
              {p.details}
            </AudioImport>
          ),
        }] : []),
      ]}
    />
  )
}
