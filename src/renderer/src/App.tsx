import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Settings, Pin, PinOff, AlertCircle } from 'lucide-react'
import { useAudioMonitor } from './hooks/useAudioMonitor'

function App() {
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(true)
  const [threshold, setThreshold] = useState(75) // Default threshold
  const [showSettings, setShowSettings] = useState(false)
  const { decibels, isRecording, error } = useAudioMonitor()

  const isBreached = decibels > threshold

  useEffect(() => {
    if (isBreached) {
      // Send IPC message to log the breach
      // @ts-ignore
      if (window.api) {
        // @ts-ignore
        window.api.logThresholdBreach({ decibels, threshold, timestamp: new Date().toISOString() })
      }
    }
  }, [isBreached, decibels, threshold])

  const toggleAlwaysOnTop = async () => {
    const newState = !isAlwaysOnTop
    // @ts-ignore
    if (window.api) {
      // @ts-ignore
      await window.api.toggleAlwaysOnTop(newState)
    }
    setIsAlwaysOnTop(newState)
  }

  // Generate dynamic colors based on decibel level and threshold
  const getGradientColor = () => {
    if (isBreached) return "from-red-500 to-rose-700"
    if (decibels > threshold - 10) return "from-yellow-400 to-orange-500"
    return "from-green-400 to-emerald-600"
  }

  return (
    <div className={`flex flex-col h-full w-full rounded-xl bg-slate-900/60 backdrop-blur-md border shadow-2xl overflow-hidden transition-colors duration-500 ${isBreached ? 'border-red-500/50 shadow-red-500/20' : 'border-white/10'}`}>
      {/* Titlebar - Draggable */}
      <div className="drag-region flex items-center justify-between p-3 bg-white/5 border-b border-white/10">
        <div className="text-xs font-semibold tracking-widest text-white/80 flex items-center gap-2">
          SOUND MONITOR
          {error && <AlertCircle size={12} className="text-red-400" />}
        </div>
        <div className="no-drag-region flex gap-1">
          <button 
            onClick={toggleAlwaysOnTop}
            className={`p-1.5 rounded-md hover:bg-white/10 transition-colors ${isAlwaysOnTop ? 'text-white' : 'text-white/40'}`}
            title="Always on top"
          >
            {isAlwaysOnTop ? <Pin size={14} /> : <PinOff size={14} />}
          </button>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={`p-1.5 rounded-md hover:bg-white/10 transition-colors ${showSettings ? 'text-white bg-white/10' : 'text-white/40'}`}
            title="Settings"
          >
            <Settings size={14} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
        {showSettings ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col w-full gap-4 no-drag-region"
          >
            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/70 uppercase tracking-wider font-semibold">Alert Threshold (dB)</label>
              <div className="flex items-center gap-3">
                <input 
                  type="range" 
                  min="30" 
                  max="120" 
                  value={threshold} 
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="flex-1 accent-emerald-500"
                />
                <span className="text-white font-mono w-8 text-right">{threshold}</span>
              </div>
            </div>
            {error && (
              <div className="text-xs text-red-400 bg-red-400/10 p-2 rounded border border-red-400/20">
                Error: {error}
              </div>
            )}
          </motion.div>
        ) : (
          <>
            <motion.div 
              className={`text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-br ${getGradientColor()}`}
              animate={{ 
                scale: isBreached ? [1, 1.1, 1] : 1,
              }}
              transition={{ repeat: isBreached ? Infinity : 0, duration: 0.5 }}
            >
              {decibels}<span className="text-2xl text-white/50 ml-1 font-normal">dB</span>
            </motion.div>
            
            <div className="mt-8 w-full h-24 flex items-end justify-center gap-1 opacity-80">
              {/* Dynamic Visualizer based on decibels */}
              {[...Array(24)].map((_, i) => {
                // Create a dynamic height based on the current decibel level, with some randomness
                const isCenter = i > 6 && i < 18
                const multiplier = isCenter ? 1 : 0.4
                const baseHeight = Math.max(4, (decibels / 120) * 100 * multiplier)
                const height = baseHeight + (Math.random() * (decibels > 40 ? 15 : 2))
                
                return (
                  <motion.div 
                    key={i}
                    className={`w-2 rounded-t-sm ${isBreached ? 'bg-red-500' : 'bg-emerald-500'}`}
                    animate={{ height: `${height}%` }}
                    transition={{ type: "tween", duration: 0.1 }}
                  />
                )
              })}
            </div>

            <div className="absolute bottom-4 left-0 w-full flex justify-center">
              <div className="text-[10px] text-white/30 uppercase tracking-widest flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  {isRecording && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isRecording ? 'bg-emerald-500' : 'bg-white/20'}`}></span>
                </span>
                {isRecording ? 'Monitoring' : 'Mic Offline'}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default App