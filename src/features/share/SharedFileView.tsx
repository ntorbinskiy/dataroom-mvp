import { Link } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PdfFrame } from '@/components/viewer/PdfFrame'
import type { SharedFilePort } from '@/features/share/share.port'

export function SharedFileView({ content }: { content: SharedFilePort }) {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex min-h-14 flex-none flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b bg-card px-4 py-2">
        <div className="flex min-w-0 flex-1 basis-52 items-center gap-3">
          {content.backTo !== null ? (
            <Button asChild variant="ghost" size="icon" className="h-8 w-8 flex-none">
              <Link to={content.backTo} aria-label="Back to folder">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium" title={content.file.name}>
              {content.file.name}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {`${content.sizeLabel} · Read only`}
            </p>
          </div>
        </div>
        {content.objectUrl !== null ? (
          <Button asChild variant="outline" size="sm">
            <a href={content.objectUrl} download={content.file.name}>
              <Download className="h-4 w-4" /> Download
            </a>
          </Button>
        ) : null}
      </header>

      <PdfFrame
        isLoading={content.isLoading}
        blobMissing={content.blobMissing}
        objectUrl={content.objectUrl}
        title={content.file.name}
      />
    </div>
  )
}
