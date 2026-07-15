import { useEffect, useState } from 'react'
import { LEVELS } from './game/levels'
import { loadProgress, saveProgress } from './game/progress'
import type { Progress } from './game/progress'
import type { GameTarget } from './hooks/useHotaru'
import { installUnlock, setMusicActive, setVolumes } from './audio/music'
import { setSfxVolume } from './audio/sfx'
import { installParallax } from './parallax'
import { Fireflies } from './components/Fireflies'
import { MenuScreen } from './screens/MenuScreen'
import { LevelsScreen } from './screens/LevelsScreen'
import { HowToScreen } from './screens/HowToScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { GameScreen } from './screens/GameScreen'

type Screen = 'menu' | 'levels' | 'howto' | 'settings' | 'game'
type VolKey = 'volAmbient' | 'volMusic' | 'volSfx'

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu')
  const [target, setTarget] = useState<GameTarget>({ kind: 'level', id: 1 })
  const [runId, setRunId] = useState(0)
  const [progress, setProgress] = useState<Progress>(loadProgress)

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  useEffect(() => {
    installUnlock()
    installParallax()
  }, [])

  useEffect(() => {
    setVolumes(progress.volAmbient, progress.volMusic)
    setSfxVolume(progress.volSfx)
  }, [progress.volAmbient, progress.volMusic, progress.volSfx])

  // Music plays only on the game screen; ambient runs everywhere.
  useEffect(() => {
    setMusicActive(screen === 'game')
  }, [screen])

  const play = (t: GameTarget) => {
    setTarget(t)
    setRunId((r) => r + 1)
    setScreen('game')
  }

  const furthest = Math.min(progress.unlocked, LEVELS.length)
  const idx = target.kind === 'level' ? LEVELS.findIndex((l) => l.id === target.id) : -1

  const title =
    target.kind === 'endless'
      ? `Infini ${target.size}×${target.size}`
      : (LEVELS.find((l) => l.id === target.id)?.name ?? `Niveau ${target.id}`)

  const onContinue = () => {
    if (target.kind === 'endless') {
      play({ kind: 'endless', size: target.size })
    } else if (idx >= 0 && idx < LEVELS.length - 1) {
      play({ kind: 'level', id: LEVELS[idx + 1].id })
    } else {
      setScreen('menu')
    }
  }

  const onResult = (stars: number) => {
    if (target.kind !== 'level') return
    const id = target.id
    setProgress((p) => ({
      ...p,
      stars: { ...p.stars, [id]: Math.max(p.stars[id] ?? 0, stars) },
      unlocked: Math.max(p.unlocked, id + 1),
    }))
  }

  const setVolume = (key: VolKey, value: number) =>
    setProgress((p) => ({ ...p, [key]: value }))

  return (
    <div className="app">
      <Fireflies />

      {screen === 'menu' && (
        <MenuScreen
          onPlay={() => play({ kind: 'level', id: furthest })}
          onLevels={() => setScreen('levels')}
          onHowto={() => setScreen('howto')}
          onSettings={() => setScreen('settings')}
          onEndless={() => play({ kind: 'endless', size: 5 })}
        />
      )}

      {screen === 'levels' && (
        <LevelsScreen
          progress={progress}
          onPick={(id) => play({ kind: 'level', id })}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'howto' && (
        <HowToScreen
          onDone={() => play({ kind: 'level', id: furthest })}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          volAmbient={progress.volAmbient}
          volMusic={progress.volMusic}
          volSfx={progress.volSfx}
          onChange={setVolume}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'game' && (
        <GameScreen
          key={runId}
          target={target}
          title={title}
          onExit={() => setScreen('menu')}
          onContinue={onContinue}
          onResult={onResult}
        />
      )}
    </div>
  )
}
