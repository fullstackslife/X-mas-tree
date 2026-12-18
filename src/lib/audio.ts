import ornamentPop from '../assets/audio/ornament-pop.mp3'
import bellJingle from '../assets/audio/bell-jingle.mp3'
import lightChime from '../assets/audio/light-chime.mp3'
import presentThud from '../assets/audio/present-thud.mp3'
import exportSuccess from '../assets/audio/export-success.mp3'
import cozyMusic from '../assets/audio/cozy-music.mp3'
import elfGiggle from '../assets/audio/elf-giggle.mp3'

export type SfxName =
  | 'ornament-pop'
  | 'bell-jingle'
  | 'light-chime'
  | 'present-thud'
  | 'export-success'
  | 'elf-giggle'

const SFX: Record<SfxName, string> = {
  'ornament-pop': ornamentPop,
  'bell-jingle': bellJingle,
  'light-chime': lightChime,
  'present-thud': presentThud,
  'export-success': exportSuccess,
  'elf-giggle': elfGiggle,
}

let soundOn = false
let music: HTMLAudioElement | null = null

function ensureMusic() {
  if (!music) {
    music = new Audio(cozyMusic)
    music.loop = true
    music.volume = 0.35
  }
  return music
}

export function isSoundOn() {
  return soundOn
}

export function setSoundOn(on: boolean) {
  soundOn = on
  const m = ensureMusic()
  if (on) {
    void m.play().catch(() => {
      /* autoplay may be blocked until gesture */
    })
  } else {
    m.pause()
    m.currentTime = 0
  }
}

export function playSfx(name: SfxName) {
  if (!soundOn) return
  const src = SFX[name]
  const audio = new Audio(src)
  audio.volume = name === 'present-thud' ? 0.55 : 0.7
  void audio.play().catch(() => {})
}

export function playPlacementSound(kind: string) {
  if (kind === 'present') playSfx('present-thud')
  else if (kind === 'lights') playSfx('light-chime')
  else if (kind === 'topper') playSfx('bell-jingle')
  else if (kind === 'elf') playSfx('elf-giggle')
  else playSfx('ornament-pop')
}
