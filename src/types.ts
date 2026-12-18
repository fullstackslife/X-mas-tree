export type TreeId =
  | 'fraser-fir'
  | 'snowy-flocked'
  | 'pencil-pine'
  | 'pink-tinsel'
  | 'charlie-brown'

export type BackgroundId = 'cozy-room' | 'snowy-window'

export type DecorationKind =
  | 'ornament'
  | 'lights'
  | 'garland'
  | 'topper'
  | 'present'
  | 'elf'

export type LightMode = 'on' | 'twinkle' | 'off'

export type LightStyle = 'warm-white' | 'multicolor' | 'twinkle'

export interface TreeDef {
  id: TreeId
  name: string
  description: string
  src: string
  maxOrnaments?: number
  leanOnPlace?: boolean
  hitPad?: number
}

export interface DecorationDef {
  id: string
  name: string
  kind: DecorationKind
  src?: string
  defaultScale: number
  lightStyle?: LightStyle
  recolor?: string
}

export interface PlacedItem {
  id: string
  decorationId: string
  kind: DecorationKind
  x: number
  y: number
  scale: number
  rotation: number
  flipX: boolean
  lightMode?: LightMode
  sparkleUntil?: number
}

export interface GameSnapshot {
  treeId: TreeId
  backgroundId: BackgroundId
  snowOn: boolean
  items: PlacedItem[]
  treeLean: number
}

export interface GameState extends GameSnapshot {
  selectedId: string | null
  soundOn: boolean
}
