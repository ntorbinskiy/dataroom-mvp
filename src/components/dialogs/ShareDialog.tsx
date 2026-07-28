import { Copy, Link2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

interface ShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemName: string
  isFolder: boolean
  /** null means no link exists yet */
  url: string | null
  isLoading: boolean
  pending: boolean
  onCreate: () => void
  onRevoke: () => void
  onCopy: () => void
}

export function ShareDialog({
  open,
  onOpenChange,
  itemName,
  isFolder,
  url,
  isLoading,
  pending,
  onCreate,
  onRevoke,
  onCopy,
}: ShareDialogProps) {
  const scope = isFolder
    ? 'Anyone with the link can browse this folder and everything inside it.'
    : 'Anyone with the link can read this file.'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">{`Share "${itemName}"`}</DialogTitle>
          <DialogDescription>{`${scope} No account needed, and they cannot change anything.`}</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <Skeleton className="h-9 w-full" />
        ) : url === null ? (
          <div className="rounded-lg border border-dashed px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">This item is not shared yet.</p>
            <Button className="mt-3" disabled={pending} onClick={onCreate}>
              <Link2 className="h-4 w-4" /> Create link
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={url}
              aria-label="Share link"
              onFocus={(event) => event.target.select()}
              className="font-mono text-xs"
            />
            <Button type="button" variant="outline" onClick={onCopy}>
              <Copy className="h-4 w-4" /> Copy
            </Button>
          </div>
        )}

        <DialogFooter>
          {url !== null ? (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={onRevoke}
              className="text-destructive hover:text-destructive"
            >
              Revoke link
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
