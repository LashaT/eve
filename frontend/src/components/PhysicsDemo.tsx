'use client'

import { useState } from 'react'
import PhysicsAvatar3D from './PhysicsAvatar3D'
import { EmotionType } from '@/types'

export default function PhysicsDemo() {
  const [emotion, setEmotion] = useState<EmotionType>('neutral')
  const [isThinking, setIsThinking] = useState(false)
  const [enablePhysics, setEnablePhysics] = useState(true)

  const emotions: { value: EmotionType; label: string; description: string }[] = [
    { value: 'neutral', label: 'Neutral', description: 'Balanced and stable' },
    { value: 'happy', label: 'Happy', description: 'Bouncy and light' },
    { value: 'excited', label: 'Excited', description: 'Very bouncy and energetic' },
    { value: 'sad', label: 'Sad', description: 'Heavy and slow' }
  ]

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Marshmallow Physics Avatar
        </h1>
        <p className="text-gray-600 mb-4">
          Click and drag the avatar to experience marshmallow-like physics interactions. 
          Different emotions affect the physics properties.
        </p>
        
        {/* Controls */}
        <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-2">
              Emotion State
            </label>
            <select 
              value={emotion} 
              onChange={(e) => setEmotion(e.target.value as EmotionType)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {emotions.map(({ value, label, description }) => (
                <option key={value} value={value}>
                  {label} - {description}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-2">
              Animation
            </label>
            <button
              onClick={() => setIsThinking(!isThinking)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                isThinking 
                  ? 'bg-blue-600 text-white hover:bg-blue-700' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {isThinking ? 'Stop Thinking' : 'Start Thinking'}
            </button>
          </div>

          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-2">
              Physics
            </label>
            <button
              onClick={() => setEnablePhysics(!enablePhysics)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                enablePhysics 
                  ? 'bg-green-600 text-white hover:bg-green-700' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {enablePhysics ? 'Physics On' : 'Physics Off'}
            </button>
          </div>
        </div>

        {/* Physics Properties Display */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-blue-50 rounded-lg">
          <div className="text-center">
            <div className="text-sm text-gray-600">Bounciness</div>
            <div className="font-semibold text-blue-600">
              {emotion === 'excited' ? 'Very High' : 
               emotion === 'happy' ? 'High' : 
               emotion === 'sad' ? 'Low' : 'Medium'}
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm text-gray-600">Weight</div>
            <div className="font-semibold text-blue-600">
              {emotion === 'excited' ? 'Very Light' : 
               emotion === 'happy' ? 'Light' : 
               emotion === 'sad' ? 'Heavy' : 'Medium'}
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm text-gray-600">Stiffness</div>
            <div className="font-semibold text-blue-600">
              {emotion === 'excited' ? 'Firm' : 
               emotion === 'happy' ? 'Medium' : 
               emotion === 'sad' ? 'Soft' : 'Balanced'}
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm text-gray-600">Segments</div>
            <div className="font-semibold text-blue-600">
              {emotion === 'excited' ? '6' : 
               emotion === 'happy' ? '5' : 
               emotion === 'sad' ? '3' : '4'}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mb-6 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg">
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">
            How to Interact:
          </h3>
          <ul className="text-yellow-700 space-y-1">
            <li>• <strong>Click and drag</strong> any part of the avatar to pull it like a marshmallow</li>
            <li>• <strong>Release</strong> to let it bounce back to its natural shape</li>
            <li>• <strong>Try different emotions</strong> to feel different physics properties</li>
            <li>• <strong>Enable thinking mode</strong> to see animated bouncing</li>
          </ul>
        </div>
      </div>

      {/* 3D Avatar Display */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <PhysicsAvatar3D 
          emotion={emotion}
          isThinking={isThinking}
          enablePhysics={enablePhysics}
          className="h-96"
        />
      </div>

      {/* Technical Details */}
      <div className="mt-8 p-6 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Technical Implementation
        </h3>
        <div className="grid md:grid-cols-2 gap-6 text-sm text-gray-600">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Physics Engine</h4>
            <ul className="space-y-1">
              <li>• React Three Rapier for physics simulation</li>
              <li>• Real-time 60fps physics updates</li>
              <li>• Soft body simulation via connected segments</li>
              <li>• Spring-based deformation mechanics</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Interactions</h4>
            <ul className="space-y-1">
              <li>• Raycast-based mouse picking</li>
              <li>• Force-based dragging with momentum</li>
              <li>• Visual deformation feedback</li>
              <li>• Emotion-driven physics properties</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}