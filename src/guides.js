// Regroupe les guides pas à pas des projets du catalogue (hors projet vedette 3D).
import { guidesBases } from './guides-bases.js'
import { guidesCapteurs } from './guides-capteurs.js'
import { guidesIntermediaire } from './guides-intermediaire.js'

export const writtenGuides = {
  ...guidesBases,
  ...guidesCapteurs,
  ...guidesIntermediaire,
}
