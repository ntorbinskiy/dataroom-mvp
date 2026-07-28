import { EllipsisVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NodeIcon } from '@/features/folder/NodeIcon'
import { formatBytes, formatCount, formatDate } from '@/core/format'
import { isFileNode } from '@/core/types'
import type { DataroomNode, NodeId } from '@/core/types'

interface NodeTableProps {
  nodes: DataroomNode[]
  /** omit when child counts are not available; folders then show no size */
  childCounts?: ReadonlyMap<NodeId, number>
  onOpen: (node: DataroomNode) => void
  onShare?: (node: DataroomNode) => void
  onRename?: (node: DataroomNode) => void
  onDelete?: (node: DataroomNode) => void
}

const headerCell =
  'px-4 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground'

export function NodeTable({
  nodes,
  childCounts,
  onOpen,
  onShare,
  onRename,
  onDelete,
}: NodeTableProps) {
  // with no handlers at all the table is a read-only listing, so the actions
  // column disappears instead of rendering an empty menu
  const hasActions = onShare !== undefined || onRename !== undefined || onDelete !== undefined

  function sizeCell(node: DataroomNode): string {
    if (isFileNode(node)) return formatBytes(node.size)
    if (childCounts === undefined) return ''
    return formatCount(childCounts.get(node.id) ?? 0, 'item')
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <table className="w-full">
        <thead>
          <tr className="border-b bg-background/55">
            <th className={headerCell}>Name</th>
            <th className={`${headerCell} w-28`}>Size</th>
            <th className={`${headerCell} hidden w-36 sm:table-cell`}>Modified</th>
            {hasActions ? <th className="w-12" /> : null}
          </tr>
        </thead>
        <tbody>
          {nodes.map((node) => (
            <tr
              key={node.id}
              tabIndex={0}
              onClick={() => onOpen(node)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onOpen(node)
                }
              }}
              className="cursor-pointer border-b transition-colors last:border-b-0 hover:bg-secondary/45 focus-visible:outline-2 focus-visible:outline-primary focus-visible:-outline-offset-2"
            >
              <td className="px-4 py-0">
                <div className="flex h-12 items-center gap-3 font-medium">
                  <NodeIcon node={node} />
                  <span className="truncate" title={node.name}>
                    {node.name}
                  </span>
                </div>
              </td>
              <td className="px-4 font-mono text-xs text-muted-foreground">{sizeCell(node)}</td>
              <td className="hidden px-4 font-mono text-xs text-muted-foreground sm:table-cell">
                {formatDate(node.updatedAt)}
              </td>
              {hasActions ? (
                <td className="px-2" onClick={(event) => event.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <EllipsisVertical className="h-4 w-4" />
                        <span className="sr-only">Actions for {node.name}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {onShare !== undefined ? (
                        <DropdownMenuItem onSelect={() => onShare(node)}>Share</DropdownMenuItem>
                      ) : null}
                      {onRename !== undefined ? (
                        <DropdownMenuItem onSelect={() => onRename(node)}>Rename</DropdownMenuItem>
                      ) : null}
                      {onDelete !== undefined ? (
                        <DropdownMenuItem
                          onSelect={() => onDelete(node)}
                          className="text-destructive"
                        >
                          Delete
                        </DropdownMenuItem>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
