import type { TreeDef } from '../types'
import fraser from '../assets/trees/fraser-fir.png'
import snowy from '../assets/trees/snowy-flocked.png'
import pencil from '../assets/trees/pencil-pine.png'
import pink from '../assets/trees/pink-tinsel.png'
import charlie from '../assets/trees/charlie-brown.png'

export const TREES: TreeDef[] = [
  {
    id: 'fraser-fir',
    name: 'Classic Fraser Fir',
    description: 'Full, dark green, and wonderfully traditional.',
    src: fraser,
    hitPad: 0.12,
  },
  {
    id: 'snowy-flocked',
    name: 'Snowy Flocked Pine',
    description: 'Soft white snow dusting on every branch.',
    src: snowy,
    hitPad: 0.12,
  },
  {
    id: 'pencil-pine',
    name: 'Slim Pencil Pine',
    description: 'Tall and narrow, perfect for small spaces.',
    src: pencil,
    hitPad: 0.18,
  },
  {
    id: 'pink-tinsel',
    name: 'Pink Tinsel Tree',
    description: 'Retro and shiny in festive pink.',
    src: pink,
    hitPad: 0.12,
  },
  {
    id: 'charlie-brown',
    name: 'Charlie Brown Tree',
    description: 'A sad little twig with room for exactly one ornament.',
    src: charlie,
    maxOrnaments: 1,
    leanOnPlace: true,
    hitPad: 0.22,
  },
]

export function getTree(id: string): TreeDef {
  return TREES.find((t) => t.id === id) ?? TREES[0]
}
