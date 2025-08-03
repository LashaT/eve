'use client'

import { useEffect, useState } from 'react'
import { authAPI, companionsAPI, extractErrorMessage } from '@/lib/api'

export default function TestPage() {
  const [status, setStatus] = useState<string>('Loading...')
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const testAPI = async () => {
      try {
        setStatus('Testing authentication...')
        
        // Test if user is authenticated
        const isAuth = authAPI.isAuthenticated()
        if (!isAuth) {
          setError('User not authenticated')
          return
        }

        setStatus('Testing companions API...')
        
        // Test companions API
        const companions = await companionsAPI.getAll()
        console.log('Companions response:', companions)
        
        if (companions && Array.isArray(companions)) {
          setData(companions)
          setStatus('Success! Data structure is correct.')
        } else {
          setError('Invalid response format')
        }
        
      } catch (err: any) {
        console.error('Test error:', err)
        setError(extractErrorMessage(err))
      }
    }

    testAPI()
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">API Test</h1>
        
        <div className="mb-4">
          <p className="text-sm text-gray-600">Status: {status}</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <strong>Error:</strong> {error}
          </div>
        )}

        {data && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            <strong>Success!</strong> Data received correctly.
            <pre className="mt-2 text-xs overflow-auto">
              {JSON.stringify(data, null, 2)}
            </pre>
          </div>
        )}

        <div className="text-sm text-gray-500">
          <p>This page tests the API endpoints to ensure data structures are correct.</p>
          <p>Check the browser console for detailed logs.</p>
        </div>
      </div>
    </div>
  )
} 