import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a plain script without types
import { manifestPath, renderThemes } from '../scripts/build-themes.js'

/**
 * `fields/themes/themes.json` is what the backends copy: it has to match the
 * theme folders. Run `node scripts/build-themes.js` after changing a `theme.yml`.
 */
describe('themes manifest', () => {
    it('matches the theme folders', () => {
        expect(readFileSync(manifestPath, 'utf8')).toBe(renderThemes())
    })
})
