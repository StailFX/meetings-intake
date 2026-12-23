import { ScreenView } from './features/shell/components/ScreenView'
import { IntakeEmotionProvider } from './theme'

export default function Screen() {
  return (
    <IntakeEmotionProvider>
      <ScreenView />
    </IntakeEmotionProvider>
  )
}
