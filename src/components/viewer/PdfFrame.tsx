import { ErrorState } from '@/components/feedback/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'

interface PdfFrameProps {
  isLoading: boolean
  blobMissing: boolean
  objectUrl: string | null
  title: string
}

/** The document pane itself, shared by the owner's viewer and the shared one. */
export function PdfFrame({ isLoading, blobMissing, objectUrl, title }: PdfFrameProps) {
  return (
    <div className="min-h-0 flex-1 bg-muted">
      {isLoading ? (
        <div className="p-6">
          <Skeleton className="mx-auto h-full min-h-96 max-w-3xl" />
        </div>
      ) : null}
      {blobMissing ? (
        <div className="p-6">
          <ErrorState message="The file contents are missing from storage." />
        </div>
      ) : null}
      {objectUrl !== null ? <iframe src={objectUrl} title={title} className="h-full w-full" /> : null}
    </div>
  )
}
