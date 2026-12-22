import { expect, it } from 'vitest'
import { pages } from '../runtime/registry'
import Dashboard from '../pages/noerd/Dashboard'
import ResourceDetail from '../pages/noerd/ResourceDetail'
import ResourceList from '../pages/noerd/ResourceList'

pages.register('noerd/ResourceList', ResourceList)
pages.register('noerd/ResourceDetail', ResourceDetail)
pages.register('noerd/Dashboard', Dashboard)

it.each([
    ['zz/GadgetsList', 'list', ResourceList],
    ['zz/GadgetDetail', 'detail', ResourceDetail],
    ['zz/GadgetSettings', 'settings', ResourceDetail],
    ['zz/GadgetDashboard', 'dashboard', Dashboard],
])('draws %s without a file of its own with the generic page of its kind', async (name, kind, page) => {
    expect(await pages.resolve(name, kind)).toBe(page)
})

it('prefers the file a project wrote', async () => {
    const own = () => null
    pages.register('zz/GadgetsList', own)

    expect(await pages.resolve('zz/GadgetsList', 'list')).toBe(own)
})

it('fails loudly on any other unknown page, whatever its name ends with', async () => {
    await expect(pages.resolve('zz/Planning', 'custom')).rejects.toThrow('Unknown page [zz/Planning].')
    await expect(pages.resolve('zz/PlanDetail')).rejects.toThrow('Unknown page [zz/PlanDetail].')
})
