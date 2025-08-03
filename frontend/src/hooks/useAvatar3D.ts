'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { EmotionType } from '@/types'

interface UseAvatar3DProps {
  autoEmotionChange?: boolean
  emotionDuration?: number
}

interface UseAvatar3DReturn {
  emotion: EmotionType
  isThinking: boolean
  setEmotion: (emotion: EmotionType) => void
  setThinking: (thinking: boolean) => void
  triggerEmotionSequence: (emotions: EmotionType[], duration?: number) => void
  stopEmotionSequence: () => void
}

export function useAvatar3D({ 
  autoEmotionChange = false, 
  emotionDuration = 3000 
}: UseAvatar3DProps = {}): UseAvatar3DReturn {
  const [emotion, setEmotion] = useState<EmotionType>('neutral')
  const [isThinking, setThinking] = useState(false)
  const [isSequenceActive, setIsSequenceActive] = useState(false)

  // Memoized emotion list for auto-cycling
  const emotionCycle: EmotionType[] = useMemo(
    () => ['neutral', 'happy', 'excited', 'neutral'],
    []
  )

  // Auto emotion change effect
  useEffect(() => {
    if (!autoEmotionChange || isSequenceActive) return

    const interval = setInterval(() => {
      setEmotion(prev => {
        const currentIndex = emotionCycle.indexOf(prev)
        const nextIndex = (currentIndex + 1) % emotionCycle.length
        return emotionCycle[nextIndex] || 'neutral'
      })
    }, emotionDuration)

    return () => clearInterval(interval)
  }, [autoEmotionChange, emotionDuration, emotionCycle, isSequenceActive])

  // Trigger a sequence of emotions
  const triggerEmotionSequence = useCallback((
    emotions: EmotionType[], 
    duration: number = emotionDuration
  ) => {
    if (emotions.length === 0) return

    setIsSequenceActive(true)
    let currentIndex = 0

    const cycleEmotions = () => {
      if (currentIndex >= emotions.length) {
        setIsSequenceActive(false)
        setEmotion('neutral')
        return
      }

      setEmotion(emotions[currentIndex] || 'neutral')
      currentIndex++

      setTimeout(cycleEmotions, duration)
    }

    cycleEmotions()
  }, [emotionDuration])

  // Stop emotion sequence and return to neutral
  const stopEmotionSequence = useCallback(() => {
    setIsSequenceActive(false)
    setEmotion('neutral')
  }, [])

  return {
    emotion,
    isThinking,
    setEmotion,
    setThinking,
    triggerEmotionSequence,
    stopEmotionSequence
  }
}