import { useState, useEffect, useRef } from 'react'

interface AudioMonitorResult {
  decibels: number
  isRecording: boolean
  error: string | null
}

export function useAudioMonitor(): AudioMonitorResult {
  const [decibels, setDecibels] = useState<number>(0)
  const [isRecording, setIsRecording] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const requestRef = useRef<number>()

  useEffect(() => {
    let isMounted = true

    const startRecording = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        
        if (!isMounted) {
          stream.getTracks().forEach(track => track.stop())
          return
        }

        streamRef.current = stream
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
        audioContextRef.current = audioContext

        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 512
        analyser.smoothingTimeConstant = 0.8
        analyserRef.current = analyser

        const source = audioContext.createMediaStreamSource(stream)
        source.connect(analyser)

        setIsRecording(true)

        const dataArray = new Uint8Array(analyser.frequencyBinCount)

        const updateDecibels = () => {
          if (!analyserRef.current) return

          analyserRef.current.getByteFrequencyData(dataArray)
          
          // Calculate RMS (Root Mean Square)
          let sum = 0
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i]
          }
          const rms = Math.sqrt(sum / dataArray.length)

          // Convert to roughly approximate dB (0-120 range for UI)
          // Byte frequency data is 0-255. 
          // We map this to a somewhat realistic looking decibel scale for the UI.
          const db = Math.max(0, Math.min(120, (rms / 255) * 120 + 20))
          
          setDecibels(Math.round(db))
          requestRef.current = requestAnimationFrame(updateDecibels)
        }

        updateDecibels()
      } catch (err: any) {
        console.error('Error accessing microphone:', err)
        if (isMounted) {
          setError(err.message || 'Failed to access microphone')
          setIsRecording(false)
        }
      }
    }

    startRecording()

    return () => {
      isMounted = false
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current)
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
    }
  }, [])

  return { decibels, isRecording, error }
}