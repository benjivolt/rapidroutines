import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/geist/wght.css'
import '@fontsource-variable/geist-mono/wght.css'
import './index.css'
import { ThemeProvider } from '@/contexts/theme-context'
import { AuthProvider } from '@/contexts/auth-context'
import { ExerciseProvider } from '@/contexts/exercise-context'
import { ChatbotProvider } from '@/contexts/chatbot-context'
import { SavedExercisesProvider } from '@/contexts/saved-exercises-context'
import { RapidTreeProvider } from '@/contexts/rapidtree-context'
import { TrackerProvider } from '@/contexts/tracker-context'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <SavedExercisesProvider>
          <ExerciseProvider>
            <ChatbotProvider>
              <RapidTreeProvider>
                <TrackerProvider>
                  <App />
                </TrackerProvider>
              </RapidTreeProvider>
            </ChatbotProvider>
          </ExerciseProvider>
        </SavedExercisesProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
)
