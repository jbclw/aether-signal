import { useEffect, useState } from 'react'
import { AmbientProvider, useAmbient } from './store/ambient'
import { SoundProvider } from './store/sound'
import { MusicProvider, useMusic } from './store/music'
import { I18nProvider, useI18n } from './store/i18n'
import ParticleField from './components/ParticleField'
import FluidField from './components/FluidField'
import CursorGlow from './components/CursorGlow'
import Nav from './components/Nav'
import Footer from './components/Footer'
import CommandPalette from './components/CommandPalette'
import AboutDialog from './components/AboutDialog'
import PWAPrompt from './components/PWAPrompt'
import MusicDeck from './components/MusicDeck'
import Hero from './sections/Hero'
import Chronos from './sections/Chronos'
import Pulse from './sections/Pulse'
import Notes from './sections/Notes'
import Focus from './sections/Focus'
import Ambient from './sections/Ambient'

export default function App() {
  return (
    <I18nProvider>
      <AmbientProvider>
        <SoundProvider>
          <MusicProvider>
            <Shell />
          </MusicProvider>
        </SoundProvider>
      </AmbientProvider>
    </I18nProvider>
  )
}

function Shell() {
  const { density, showGrid, scanline, backgroundMode } = useAmbient()
  const { toggleLang } = useI18n()
  const music = useMusic()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)

  // 全局快捷键：⌘K 命令面板，⌘I 关于，⌘L 切换语言
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        setAboutOpen((v) => !v)
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        toggleLang()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleLang])

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* 背景层：粒子网络 / WebGL 流体光场 可切换 */}
      <div className="fixed inset-0 z-0">
        {backgroundMode === 'fluid' ? (
          <FluidField density={density} />
        ) : (
          <ParticleField density={density} interactive />
        )}
      </div>

      {/* 网格底纹 */}
      {showGrid && (
        <div className="grid-bg pointer-events-none fixed inset-0 z-[1] opacity-60" />
      )}

      {/* 顶部渐隐 */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[2] h-32 bg-gradient-to-b from-[var(--ink-950)] to-transparent" />

      {/* 扫描线 */}
      {scanline && (
        <div className="pointer-events-none fixed inset-0 z-[3] overflow-hidden">
          <div
            className="absolute inset-x-0 h-24 animate-scanline"
            style={{
              background:
                'linear-gradient(to bottom, transparent, var(--accent-dim), transparent)',
              opacity: 0.18,
              mixBlendMode: 'screen',
            }}
          />
        </div>
      )}

      {/* 噪点叠层 */}
      <div
        className="pointer-events-none fixed inset-0 z-[4] opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* 鼠标光晕 */}
      <CursorGlow />

      {/* 前景 */}
      <div className="relative z-10">
        <Nav
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenAbout={() => setAboutOpen(true)}
        />
        <main>
          <Hero onOpenPalette={() => setPaletteOpen(true)} />
          <Chronos />
          <Pulse />
          <Notes />
          <Focus />
          <Ambient />
        </main>
        <Footer />
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenMusic={() => music.setDeckOpen(true)}
      />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <PWAPrompt />
      <MusicDeck />
    </div>
  )
}
