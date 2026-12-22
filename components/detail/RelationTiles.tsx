import { useConditions } from '../../hooks/useConditions'
import { useSurface } from '../../hooks/useSurface'
import { __ } from '../../runtime/i18n'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import type { RelationTile } from './types'

function accessibleName(tile: RelationTile): string {
    return tile.count === null ? tile.label : `${tile.label} (${tile.count})`
}

/** The relation tiles above a saved record's form; the form reads again when a tile's modal closes. */
export default function RelationTiles({ tiles }: { tiles: RelationTile[] }) {
    const surface = useSurface()
    const visible = useConditions()

    // When every tile is conditional the row follows them, so it never stays as an empty box.
    const rowVisible = tiles.some((tile) => visible(tile.show))

    function open(tile: RelationTile): void {
        surface.follow({ url: tile.url, modal: true }, { onClose: () => void surface.reload() })
    }

    if (tiles.length === 0) {
        return null
    }

    return (
        <div
            style={rowVisible ? undefined : { display: 'none' }}
            role="group"
            aria-label={__('Related records')}
            data-noerd-relations
            className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
        >
            {tiles.map((tile) => (
                <Button
                    key={tile.key}
                    style={visible(tile.show) ? undefined : { display: 'none' }}
                    variant="secondary"
                    type="button"
                    icon={tile.icon}
                    aria-label={accessibleName(tile)}
                    data-noerd-relation={tile.key}
                    title={tile.label}
                    className="h-auto! min-h-8 w-full justify-start! px-3!"
                    onClick={() => open(tile)}
                >
                    {/*
                     * A long label wraps between words onto a second line; a word too long for the tile is hyphenated
                     * in the page's language, never split anywhere, and what still does not fit is cut off — the title names it whole.
                     */}
                    <span className="line-clamp-2 min-w-0 flex-1 text-left leading-tight hyphens-auto [overflow-wrap:normal] [word-break:normal]">{tile.label}</span>
                    {tile.count !== null && <Badge data-noerd-relation-count>{tile.count}</Badge>}
                </Button>
            ))}
        </div>
    )
}
