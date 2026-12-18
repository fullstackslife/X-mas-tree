import type { DecorationDef } from '../types'

import baubleRed from '../assets/decorations/bauble-red.png'
import baubleCrimson from '../assets/decorations/bauble-crimson.png'
import baubleGold from '../assets/decorations/bauble-gold.png'
import baubleYellowGold from '../assets/decorations/bauble-yellow-gold.png'
import baubleSilver from '../assets/decorations/bauble-silver.png'
import baubleChrome from '../assets/decorations/bauble-chrome.png'
import baubleBlue from '../assets/decorations/bauble-blue.png'
import baubleSky from '../assets/decorations/bauble-sky.png'
import baublePink from '../assets/decorations/bauble-pink.png'
import baubleRose from '../assets/decorations/bauble-rose.png'
import baubleCandySwirl from '../assets/decorations/bauble-candy-swirl.png'
import baubleEmerald from '../assets/decorations/bauble-emerald.png'

import candyCaneRed from '../assets/decorations/candy-cane-red.png'
import candyCaneMint from '../assets/decorations/candy-cane-mint.png'
import gingerbreadMan from '../assets/decorations/gingerbread-man.png'
import gingerbreadStar from '../assets/decorations/gingerbread-star.png'
import snowflakeBlue from '../assets/decorations/snowflake-blue.png'
import snowflakeWhite from '../assets/decorations/snowflake-white.png'
import miniStarGold from '../assets/decorations/mini-star-gold.png'
import miniStarSilver from '../assets/decorations/mini-star-silver.png'
import heartRed from '../assets/decorations/heart-red.png'
import bellGold from '../assets/decorations/bell-gold.png'
import hollySprig from '../assets/decorations/holly-sprig.png'
import pinecone from '../assets/decorations/pinecone.png'

import topperStar from '../assets/decorations/topper-star.png'
import topperAngel from '../assets/decorations/topper-angel.png'
import topperBow from '../assets/decorations/topper-bow.png'
import garlandGold from '../assets/decorations/garland-gold-tinsel.png'
import garlandRed from '../assets/decorations/garland-red-beads.png'
import garlandPopcorn from '../assets/decorations/garland-popcorn.png'
import presentRed from '../assets/decorations/present-red.png'
import presentGreen from '../assets/decorations/present-green.png'
import presentBlue from '../assets/decorations/present-blue.png'
import presentBrown from '../assets/decorations/present-brown.png'
import presentGold from '../assets/decorations/present-gold.png'
import presentCandy from '../assets/decorations/present-candy.png'

import elfShelfSitter from '../assets/decorations/elf-shelf-sitter.png'
import elfSitting from '../assets/decorations/elf-sitting.png'
import elfPeeking from '../assets/decorations/elf-peeking.png'
import elfUpsideDown from '../assets/decorations/elf-upside-down.png'
import elfStanding from '../assets/decorations/elf-standing.png'

export const DECORATIONS: DecorationDef[] = [
  { id: 'bauble-red', name: 'Red Bauble', kind: 'ornament', src: baubleRed, defaultScale: 0.45 },
  { id: 'bauble-crimson', name: 'Crimson Bauble', kind: 'ornament', src: baubleCrimson, defaultScale: 0.45 },
  { id: 'bauble-gold', name: 'Gold Bauble', kind: 'ornament', src: baubleGold, defaultScale: 0.45 },
  { id: 'bauble-yellow-gold', name: 'Yellow Gold Bauble', kind: 'ornament', src: baubleYellowGold, defaultScale: 0.45 },
  { id: 'bauble-silver', name: 'Silver Bauble', kind: 'ornament', src: baubleSilver, defaultScale: 0.45 },
  { id: 'bauble-chrome', name: 'Chrome Bauble', kind: 'ornament', src: baubleChrome, defaultScale: 0.45 },
  { id: 'bauble-blue', name: 'Blue Bauble', kind: 'ornament', src: baubleBlue, defaultScale: 0.45 },
  { id: 'bauble-sky', name: 'Sky Bauble', kind: 'ornament', src: baubleSky, defaultScale: 0.45 },
  { id: 'bauble-pink', name: 'Pink Bauble', kind: 'ornament', src: baublePink, defaultScale: 0.45 },
  { id: 'bauble-rose', name: 'Rose Bauble', kind: 'ornament', src: baubleRose, defaultScale: 0.45 },
  { id: 'bauble-candy-swirl', name: 'Candy Swirl Bauble', kind: 'ornament', src: baubleCandySwirl, defaultScale: 0.45 },
  { id: 'bauble-emerald', name: 'Emerald Bauble', kind: 'ornament', src: baubleEmerald, defaultScale: 0.45 },

  { id: 'candy-cane-red', name: 'Candy Cane', kind: 'ornament', src: candyCaneRed, defaultScale: 0.5 },
  { id: 'candy-cane-mint', name: 'Mint Candy Cane', kind: 'ornament', src: candyCaneMint, defaultScale: 0.5 },
  { id: 'gingerbread-man', name: 'Gingerbread Man', kind: 'ornament', src: gingerbreadMan, defaultScale: 0.5 },
  { id: 'gingerbread-star', name: 'Gingerbread Star', kind: 'ornament', src: gingerbreadStar, defaultScale: 0.48 },
  { id: 'snowflake-blue', name: 'Blue Snowflake', kind: 'ornament', src: snowflakeBlue, defaultScale: 0.48 },
  { id: 'snowflake-white', name: 'White Snowflake', kind: 'ornament', src: snowflakeWhite, defaultScale: 0.48 },
  { id: 'mini-star-gold', name: 'Gold Mini Star', kind: 'ornament', src: miniStarGold, defaultScale: 0.42 },
  { id: 'mini-star-silver', name: 'Silver Mini Star', kind: 'ornament', src: miniStarSilver, defaultScale: 0.42 },
  { id: 'heart-red', name: 'Red Heart', kind: 'ornament', src: heartRed, defaultScale: 0.45 },
  { id: 'bell-gold', name: 'Golden Bell', kind: 'ornament', src: bellGold, defaultScale: 0.45 },
  { id: 'holly-sprig', name: 'Holly Sprig', kind: 'ornament', src: hollySprig, defaultScale: 0.48 },
  { id: 'pinecone', name: 'Pinecone', kind: 'ornament', src: pinecone, defaultScale: 0.48 },

  { id: 'lights-warm', name: 'Warm White Lights', kind: 'lights', defaultScale: 1, lightStyle: 'warm-white' },
  { id: 'lights-multicolor', name: 'Multicolor Lights', kind: 'lights', defaultScale: 1, lightStyle: 'multicolor' },
  { id: 'lights-twinkle', name: 'Twinkle Lights', kind: 'lights', defaultScale: 1, lightStyle: 'twinkle' },

  { id: 'garland-gold-tinsel', name: 'Gold Tinsel', kind: 'garland', src: garlandGold, defaultScale: 0.85 },
  { id: 'garland-red-beads', name: 'Red Beads', kind: 'garland', src: garlandRed, defaultScale: 0.85 },
  { id: 'garland-popcorn', name: 'Popcorn String', kind: 'garland', src: garlandPopcorn, defaultScale: 0.85 },

  { id: 'topper-star', name: 'Star Topper', kind: 'topper', src: topperStar, defaultScale: 0.55 },
  { id: 'topper-angel', name: 'Angel Topper', kind: 'topper', src: topperAngel, defaultScale: 0.55 },
  { id: 'topper-bow', name: 'Bow Topper', kind: 'topper', src: topperBow, defaultScale: 0.55 },

  { id: 'present-red', name: 'Red Present', kind: 'present', src: presentRed, defaultScale: 0.55 },
  { id: 'present-green', name: 'Green Present', kind: 'present', src: presentGreen, defaultScale: 0.55 },
  { id: 'present-blue', name: 'Blue Present', kind: 'present', src: presentBlue, defaultScale: 0.55 },
  { id: 'present-brown', name: 'Brown Present', kind: 'present', src: presentBrown, defaultScale: 0.5 },
  { id: 'present-gold', name: 'Gold Present', kind: 'present', src: presentGold, defaultScale: 0.5 },
  { id: 'present-candy', name: 'Candy Present', kind: 'present', src: presentCandy, defaultScale: 0.5 },

  { id: 'elf-shelf-sitter', name: 'Elf on a Shelf', kind: 'elf', src: elfShelfSitter, defaultScale: 0.62 },
  { id: 'elf-sitting', name: 'Sitting Elf', kind: 'elf', src: elfSitting, defaultScale: 0.55 },
  { id: 'elf-peeking', name: 'Peeking Elf', kind: 'elf', src: elfPeeking, defaultScale: 0.55 },
  { id: 'elf-upside-down', name: 'Upside Down Elf', kind: 'elf', src: elfUpsideDown, defaultScale: 0.55 },
  { id: 'elf-standing', name: 'Standing Elf', kind: 'elf', src: elfStanding, defaultScale: 0.55 },
]

export function getDecoration(id: string): DecorationDef | undefined {
  return DECORATIONS.find((d) => d.id === id)
}

export const ORNAMENT_COUNT = DECORATIONS.filter((d) => d.kind === 'ornament').length

export const ELF_DECORATIONS = DECORATIONS.filter((d) => d.kind === 'elf')
