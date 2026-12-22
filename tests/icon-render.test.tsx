import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import Icon from '../components/ui/Icon'
import { resolveIcon } from '../components/ui/lucide'
import { icons } from '../runtime/registry'
import { settled } from './ui-support'

/*
 | What ui-controls.test.tsx leaves to this file: the Lucide icons by both
 | spellings, a component a module registered under a name, and that every
 | icon name the frontend writes itself exists in the installed version.
 */

/** Resolved like an import: npm may hoist the package into the host. */
const lucide = dirname(createRequire(import.meta.url).resolve('lucide-react/package.json'))
const iconNames = readdirSync(join(lucide, 'dist/esm/icons')).map((file) => file.split('.')[0]!)

afterEach(() => cleanup())

describe('Icon', () => {
    it.each(['clock', 'lucide:clock'])('renders the Lucide icon %s', async (name) => {
        const view = render(<Icon name={name} />)
        await settled()

        expect(view.container.querySelector('svg')!.getAttribute('class')).toContain('lucide-clock')
    })

    it('renders an icon Lucide renamed by its old name', async () => {
        const view = render(<Icon name="activity-square" />)
        await settled()

        expect(view.container.querySelector('svg')!.getAttribute('class')).toContain('lucide-square-activity')
    })

    it('renders a component a module registered by its name', () => {
        icons.register('zz::icons.app', () => <i className="zz-app" />)

        expect(render(<Icon name="zz::icons.app" />).container.querySelector('.zz-app')).not.toBeNull()
    })

    it('renders nothing for a name Lucide does not know', async () => {
        const view = render(<Icon name="zz-no-such-icon" />)
        await settled()

        expect(view.container.innerHTML).toBe('')
    })
})

describe('icon names', () => {
    it('never resolves a registered name', () => {
        expect(resolveIcon('sales::icons.app')).toBeNull()
    })

    // A Lucide update renames icons; every name the frontend writes itself must still exist.
    it('names only icons the installed version has', () => {
        const sources = (dir: string): string[] =>
            readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
                const path = join(dir, entry.name)
                if (entry.isDirectory()) {
                    return ['node_modules', 'tests', 'testing'].includes(entry.name) ? [] : sources(path)
                }

                return /\.(tsx|ts)$/.test(entry.name) ? [path] : []
            })

        const used = new Set<string>()
        for (const file of sources('.')) {
            const text = readFileSync(file, 'utf8')
            for (const match of text.matchAll(
                /(?<![:\w-])icon="([a-z][a-z0-9-]*)"|<Icon\b[^>]*?(?<![:\w-])name="([a-z][a-z0-9-]*)"|\bicon\??: '([a-z][a-z0-9-]*)'|\.icon \?\? '([a-z][a-z0-9-]*)'/gs,
            )) {
                used.add(match[1] ?? match[2] ?? match[3] ?? match[4])
            }
            // A bound name (`icon={open ? 'x' : 'menu'}`): the literals it can result in.
            for (const match of text.matchAll(/(?<![\w-])icon=\{([^}]*)\}|<Icon\b[^>]*?\bname=\{([^}]*)\}/gs)) {
                for (const literal of (match[1] ?? match[2]).matchAll(/(?:^|[?:])\s*'([a-z][a-z0-9-]*)'/g)) {
                    used.add(literal[1])
                }
            }
        }

        // `icon: 'text-blue-400'` of a colour map is a class, no icon.
        for (const name of used) {
            if (/^(text|bg|fill|stroke|border)-/.test(name)) {
                used.delete(name)
            }
        }

        expect(used.size).toBeGreaterThan(10)
        expect([...used].filter((name) => !iconNames.includes(name))).toEqual([])
    })
})
