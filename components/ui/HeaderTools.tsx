import { download } from '../../core/messages'
import { useSurface } from '../../hooks/useSurface'
import type { HeaderTool, HeaderToolComponent } from '../detail/types'
import { knownShellEntries, shell } from '../../runtime/registry'
import Button from './Button'

function ToolComponent({ tool }: { tool: HeaderToolComponent }) {
    const Component = shell.get(tool.key)

    return Component ? <Component {...tool.props} /> : null
}

/** The icon buttons modules add to the header of every list and form. */
export default function HeaderTools({ tools }: { tools: HeaderTool[] }) {
    const surface = useSurface()

    const knownTools = tools.filter((tool) => !('props' in tool) || knownShellEntries([tool]).length > 0)

    if (knownTools.length === 0) {
        return null
    }

    return (
        <div className="flex shrink-0 items-center gap-2">
            {knownTools.map((tool) =>
                'props' in tool ? (
                    <ToolComponent key={tool.key} tool={tool} />
                ) : (
                    <Button
                        key={tool.key}
                        variant="control"
                        type="button"
                        className="h-8"
                        icon={tool.icon ?? 'layout-grid'}
                        title={tool.label}
                        aria-label={tool.label}
                        data-header-tool={tool.key}
                        onClick={() => (tool.download ? download(tool.link.url) : surface.follow(tool.link))}
                    />
                ),
            )}
        </div>
    )
}
