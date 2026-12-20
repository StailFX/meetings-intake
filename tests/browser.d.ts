// Exposed by the in-page fixtures and browser event probes.
interface Window {
  positions: Set<number>
  entrances: number[]
  loadedUrl: string
  finish(): void
  openModule(version: string, name?: string): void
  motion: Array<[string, string]>
  sections: string[]
}
declare var mic: MediaRecorder
declare var releaseQuestions: () => void
declare var __crash: boolean
