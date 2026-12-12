import Shell from './Shell'
import { IntakeEmotionProvider } from './theme'

export default function Screen() {
  return (
    <IntakeEmotionProvider>
      <Shell />
    </IntakeEmotionProvider>
  )
}
