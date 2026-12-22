import { Button, FileDropzone, ProgressBar, Tabs, TextArea } from '@replica/ui'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AudioImport } from '../AudioImport'
import { protocolLimit, sharedMeetings, type MeetingAccess } from '../meetingApi'
import { runProgressLabel, runProgressPercent } from '../meetingImportProgress'
import type { SavedMeeting } from '../meetingStorage'
import { participantNames } from '../participantNames'
import { sandbox } from '../releaseRuntime'
import type { ParsedTranscript } from '../transcriptImport'
import { defaultTimeZone, todayInZone } from './meetingFormat'
import { MeetingFormDetails } from './MeetingFormDetails'
import { ImportCard, ImportFormCard } from './meetingsPrimitives'
import { SegmentPreview } from './SegmentPreview'
import type { ImportRoute, MeetingDraft, MeetingErrors, MeetingField, MeetingPrefill } from './types'
import { useMeetingFormSubmit } from './useMeetingFormSubmit'
import { useMeetingZones } from './zoneOptions'

type Props = {
  draft?: MeetingDraft
  aiParse?: boolean
  teamMembers: readonly string[]
  prefill?: MeetingPrefill
  resumeJobId?: string
  onResumeCleared?: () => void
  onAudioJobChange?: () => void
  initialSource?: ImportRoute['initialSource']
  onImported?: (id: string) => void
  onSaved: (meeting: SavedMeeting, analyzeError?: { text: string; planLimit: boolean }) => void
  onAnalyzed?: (meeting: SavedMeeting, protocolPath: string) => void
  access: MeetingAccess
  previous?: SavedMeeting
  navigate?: (path: string) => void
  onCancel?: () => void
}

export function MeetingForm({
  initialSource, draft, aiParse = true, teamMembers, prefill, resumeJobId, onResumeCleared,
  onAudioJobChange, onImported, onSaved, onAnalyzed, access, previous, navigate, onCancel,
}: Props) {
  const [timeZone, setTimeZone] = useState(() => previous?.timeZone ?? draft?.current?.timeZone ?? defaultTimeZone())
  const [dateTouched, setDateTouched] = useState(Boolean(previous?.meetingDate || prefill?.meetingDate || draft?.current?.meetingDate))
  const [title, setTitle] = useState(previous?.title ?? prefill?.title ?? draft?.current?.title ?? '')
  const [meetingDate, setMeetingDate] = useState(() => previous?.meetingDate ?? prefill?.meetingDate ?? draft?.current?.meetingDate ?? todayInZone(timeZone))
  const { zones, hydrateZones } = useMeetingZones(meetingDate, timeZone)
  const [participants, setParticipants] = useState(previous?.participants.join(', ') ?? prefill?.participants ?? draft?.current?.participants ?? '')
  const [text, setText] = useState(() => {
    const transcript = previous?.transcript
    if (transcript && (transcript.sourceKind === 'text' || transcript.sourceKind === 'txt')) return transcript.original
    return draft?.current?.text ?? ''
  })
  useEffect(() => {
    if (draft) draft.current = { title, meetingDate, timeZone, participants, text }
  }, [draft, title, meetingDate, timeZone, participants, text])

  const [file, setFile] = useState<File>()
  const [audioActive, setAudioActive] = useState(false)
  const hasAudioImport = Boolean(onImported)
  const [source, setSource] = useState<'text' | 'file' | 'audio'>(hasAudioImport && (initialSource || resumeJobId) ? 'audio' : 'text')
  useEffect(() => { if (hasAudioImport && initialSource) setSource('audio') }, [hasAudioImport, initialSource])
  useEffect(() => { if (hasAudioImport && resumeJobId) setSource('audio') }, [hasAudioImport, resumeJobId])

  const [preview, setPreview] = useState<ParsedTranscript>()
  const [errors, setErrors] = useState<MeetingErrors>({})
  const submitState = useMeetingFormSubmit({
    access, aiParse, draft, prefill, previous, title, meetingDate, timeZone, participants, text, file, source,
    setErrors, setPreview, onSaved, onAnalyzed,
  })

  function update(field: MeetingField) {
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    submitState.setError('')
    setPreview(undefined)
  }

  const previewLimit = useMemo(() => preview && protocolLimit(preview.segments), [preview])
  const canSaveAndAnalyze = !previous && Boolean(onAnalyzed) && !sandbox && access === sharedMeetings
  const prefillAgendaId = prefill?.agendaId
  const details = (
    <MeetingFormDetails audioMode={source === 'audio'} busy={submitState.busy} title={title} setTitle={setTitle}
      participants={participants} setParticipants={setParticipants} teamMembers={teamMembers}
      meetingDate={meetingDate} setMeetingDate={setMeetingDate} dateTouched={dateTouched} setDateTouched={setDateTouched}
      hasPrevious={Boolean(previous)} timeZone={timeZone} setTimeZone={setTimeZone} zones={zones}
      hydrateZones={hydrateZones} errors={errors} onFieldChange={update} />
  )

  return <>
    <ImportFormCard className="ri-card" noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); if (source !== 'audio') void submitState.prepare(true, false) }}>
      <fieldset disabled={submitState.busy}>
        <legend>{previous ? 'Обновление встречи' : 'Новая встреча'}</legend>
        {!previous && prefillAgendaId && (
          <div className="ri-agenda-banner" role="note">
            <span>Встреча создаётся по сохранённой повестке — название, дата и ведущие подставлены.</span>
            {navigate && <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/agendas/' + encodeURIComponent(prefillAgendaId))}>Открыть повестку ↗</Button>}
          </div>
        )}
        <Tabs<'text' | 'file' | 'audio'> className="ri-sources" aria-label="Ввод расшифровки" value={source}
          onChange={(v) => { setSource(v); update('transcript') }} items={[
            { value: 'text', label: 'Текст', disabled: submitState.busy || audioActive, content: (
              <TextArea label="Расшифровка" minRows={7} placeholder={'Анна: Смету отправим к пятнице.\nОлег: Договор проверю завтра.'}
                value={text} error={errors.transcript} onValueChange={(v) => { setText(v); update('transcript') }} />
            ) },
            { value: 'file', label: 'Файл', disabled: submitState.busy || audioActive, content: <>
              <FileDropzone label="Файл расшифровки" disabled={submitState.busy} accept=".txt,.json,text/plain,application/json"
                hint="Поддерживаются текстовые расшифровки TXT и JSON"
                onFiles={([selected]) => { setFile(selected); update('transcript') }}
                onReject={([issue]) => { setFile(undefined); update('transcript'); setErrors((c) => ({ ...c, transcript: issue.message })) }} />
              {errors.transcript && <span role="alert">{errors.transcript}</span>}
              {file && <span className="ri-file-name">{file.name}</span>}
            </> },
            ...(onImported ? [{ value: 'audio' as const, label: (
              <><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 7v2M6 3v10M10 5v6M14 7v2" /></svg>Аудио</>
            ), disabled: submitState.busy, content: (
              <AudioImport meeting={{ title: title.trim(), meetingDate, timeZone: timeZone.trim(), participants: participantNames(participants) }}
                resumeJobId={resumeJobId} onResumeCleared={onResumeCleared} onJobChange={onAudioJobChange}
                onSaved={onImported} onSaving={submitState.setBusy} onActive={setAudioActive}>{details}</AudioImport>
            ) }] : []),
          ]} />
        {source !== 'audio' && details}
        {source !== 'audio' && <div className="ri-actions ri-form-footer">
          <Button variant="secondary" type="button" onClick={() => void submitState.prepare(false, false)}>Предпросмотр</Button>
          {canSaveAndAnalyze ? <>
            <Button variant="secondary" type="submit">Сохранить встречу</Button>
            <Button type="button" className="ri-primary" onClick={() => void submitState.prepare(true, true)}>Сохранить и разобрать</Button>
          </> : <Button type="submit">{previous ? 'Сохранить редакцию' : 'Сохранить встречу'}</Button>}
          {onCancel && <Button variant="secondary" type="button" onClick={onCancel}>Отмена</Button>}
        </div>}
      </fieldset>
      {submitState.busy && <div role="status">
        <ProgressBar height={14} tone="pine"
          label={submitState.analyzingProgress ? runProgressLabel(submitState.analyzingProgress.event) : source === 'audio' ? 'Сохраняем встречу…' : 'Обрабатываем расшифровку…'}
          value={submitState.analyzingProgress ? runProgressPercent(submitState.analyzingProgress) : undefined} />
      </div>}
      {submitState.error && <p role="alert">{submitState.error}</p>}
    </ImportFormCard>
    {preview && <ImportCard className="ri-card"><h2>Предпросмотр расшифровки</h2>
      {previewLimit && !sandbox && <p role="alert">{previewLimit} Вы можете сохранить оригинал или разбить текст на части.</p>}
      <SegmentPreview transcript={preview} /></ImportCard>}
  </>
}
