'use client'

import { useState, useCallback, useMemo } from 'react'

// Web Speech API type declarations
declare global {
  interface Window {
    webkitSpeechRecognition: any
    SpeechRecognition: any
  }
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult
  readonly length: number
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative
  readonly isFinal: boolean
}

interface SpeechRecognitionAlternative {
  readonly transcript: string
  readonly confidence: number
}

interface UseSpeechRecognitionReturn {
  isListening: boolean
  isSupported: boolean
  startListening: () => void
  stopListening: () => void
  transcript: string
  error: string | null
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isSupported = useMemo(
    () => 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window,
    []
  )

  const recognition = useMemo(() => {
    if (!isSupported) return null

    const SpeechRecognition = 
      window.webkitSpeechRecognition || window.SpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'

    return recognition
  }, [isSupported])

  const startListening = useCallback(() => {
    if (!recognition || isListening) return

    setError(null)
    setTranscript('')

    recognition.onstart = () => setIsListening(true)
    
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[0]?.[0]?.transcript || ''
      setTranscript(result)
    }
    
    recognition.onerror = (event: any) => {
      setError(event.error || 'Speech recognition error')
      setIsListening(false)
    }
    
    recognition.onend = () => setIsListening(false)

    try {
      recognition.start()
    } catch (err) {
      setError('Failed to start speech recognition')
      setIsListening(false)
    }
  }, [recognition, isListening])

  const stopListening = useCallback(() => {
    if (!recognition || !isListening) return
    
    recognition.stop()
    setIsListening(false)
  }, [recognition, isListening])

  return {
    isListening,
    isSupported,
    startListening,
    stopListening,
    transcript,
    error
  }
}