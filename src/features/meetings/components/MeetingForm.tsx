import { Button, ProgressBar } from '@replica/ui'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { protocolLimit, sharedMeetings, type MeetingAccess } from '../../../meetingApi'
import { runProgressLabel, runProgressPercent } from '../../../meetingImportProgress'
import type { SavedMeeting } from '../../../meetingStorage'
import { sandbox } from '../../../releaseRuntime'
import type { ParsedTranscript } from '../../../transcriptImport'
import { useMeetingFormSubmit } from '../hooks/useMeetingFormSubmit'
import { useMeetingZones } from '../hooks/useMeetingZones'
import { defaultTimeZone, todayInZone } from '../model/format'
import type { ImportRoute, MeetingDraft, MeetingErrors, MeetingField, MeetingPrefill } from '../model/types'
import { ImportCard, ImportFormCard } from '../styles/primitives'
import { MeetingFormDetails } from './MeetingFormDetails'
import { MeetingFormTabs } from './MeetingFormTabs'
import { SegmentPreview } from './SegmentPreview'

type Props = {
  draft?: MeetingDraft; aiParse?: boolean; teamMembers: readonly string[]; prefill?: MeetingPrefill
  resumeJobId?: string; onResumeCleared?: () => void; onAudioJobChange?: () => void
  initialSource?: ImportRoute['initialSource']; onImported?: (id: string) => void
  onSaved: (meeting: SavedMeeting, analyzeError?: { text: string; planLimit: boolean }) => void
  onAnalyzed?: (meeting: SavedMeeting, protocolPath: string) => void
  access: MeetingAccess; previous?: SavedMeeting; navigate?: (path: string) => void; onCancel?: () => void
}

export function MeetingForm(p: Props) {
  const { initialSource, draft, aiParse = true, teamMembers, prefill, resumeJobId, onImported, onSaved, onAnalyzed, access, previous, navigate, onCancel } = p
  const [timeZone, setTimeZone] = useState(() => previous?.timeZone ?? draft?.current?.timeZone ?? defaultTimeZone())
  const [dateTouched, setDateTouched] = useState(Boolean(previous?.meetingDate || prefill?.meetingDate || draft?.current?.meetingDate))
  const [title, setTitle] = useState(previous?.title ?? prefill?.title ?? draft?.current?.title ?? '')
  const [meetingDate, setMeetingDate] = useState(() => previous?.meetingDate ?? prefill?.meetingDate ?? draft?.current?.meetingDate ?? todayInZone(timeZone))
  const { zones, hydrateZones } = useMeetingZones(meetingDate, timeZone)
  const [participants, setParticipants] = useState(previous?.participants.join(', ') ?? prefill?.participants ?? draft?.current?.participants ?? '')
  const [text, setText] = useState(() => {
    const t = previous?.transcript
    return t && (t.sourceKind === 'text' || t.sourceKind === 'txt') ? t.original : (draft?.current?.text ?? '')
  })
  useEffect(() => { if (draft) draft.current = { title, meetingDate, timeZone, participants, text } }, [draft, title, meetingDate, timeZone, participants, text])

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
  const update = (field: MeetingField) => { setErrors((prev) => ({ ...prev, [field]: undefined })); submitState.setError(''); setPreview(undefined) }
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
        <MeetingFormTabs source={source} setSource={setSource} busy={submitState.busy} setBusy={submitState.setBusy}
          audioActive={audioActive} setAudioActive={setAudioActive} title={title} meetingDate={meetingDate}
          timeZone={timeZone} participants={participants} text={text} setText={setText} file={file} setFile={setFile}
          errors={errors} setErrors={setErrors} resumeJobId={resumeJobId} onResumeCleared={p.onResumeCleared}
          onAudioJobChange={p.onAudioJobChange} onImported={onImported} onFieldChange={update} details={details} />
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
