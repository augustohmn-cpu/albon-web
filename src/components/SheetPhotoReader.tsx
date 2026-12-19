import { useMutation } from '@tanstack/react-query'
import { Camera, ImagePlus, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { preparePhoto } from '@/lib/preparePhoto'
import type { SheetDraft } from '@/lib/types'

interface ReadPhoto {
  url: string
  summary: string
}

/**
 * "Ler da foto": sends a photo of the "Lotes Por Remessa" sheet to the API, which reads it
 * with AI. The page decides how to fill the form; nothing is saved here. Several photos can
 * be read in a row (long sheets, or a photo that cut part of it).
 */
export function SheetPhotoReader({
  onRead,
  warnings,
}: {
  /** Fills the form; returns a one-line summary of what was added. */
  onRead: (draft: SheetDraft) => string
  /** Things to check, from the last photo. */
  warnings: string[]
}) {
  const input = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<ReadPhoto[]>([])

  // Free the photo previews when leaving the page
  const urls = useRef<string[]>([])
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  const read = useMutation({
    mutationFn: async (file: File) => {
      const photo = await preparePhoto(file)
      const form = new FormData()
      form.append('photo', photo, 'ficha.jpg')
      const draft = await api<SheetDraft>('/intake/sheet', { method: 'POST', body: form })
      return { draft, photo }
    },
    onSuccess: ({ draft, photo }) => {
      const summary = onRead(draft)
      const url = URL.createObjectURL(photo)
      urls.current.push(url)
      setPhotos((current) => [...current, { url, summary }])
    },
  })

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // the same photo can be chosen again
    if (file) read.mutate(file)
  }

  return (
    <section
      aria-labelledby="photo-reader-title"
      className="bg-card relative overflow-hidden rounded-xl border p-5"
    >
      <div aria-hidden className="bg-brand/10 pointer-events-none absolute -top-16 -right-16 size-48 rounded-full blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <span className="bg-brand/15 text-brand-text flex size-10 shrink-0 items-center justify-center rounded-lg">
            <Camera className="size-5" />
          </span>
          <div>
            <h2 id="photo-reader-title" className="font-semibold">
              Ler da foto da ficha
            </h2>
            <p className="text-muted-foreground text-sm">
              Tire uma foto da ficha Lotes Por Remessa. A leitura preenche o formulário e você confere
              antes de salvar.
            </p>
          </div>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={handleFile}
        />
        <Button
          type="button"
          size="lg"
          className="h-11 shrink-0"
          disabled={read.isPending}
          onClick={() => input.current?.click()}
        >
          {read.isPending ? (
            <LoaderCircle className="animate-spin" />
          ) : photos.length ? (
            <ImagePlus />
          ) : (
            <Camera />
          )}
          {read.isPending ? 'Lendo a ficha…' : photos.length ? 'Ler outra foto' : 'Tirar ou escolher foto'}
        </Button>
      </div>

      <div aria-live="polite" className="relative">
        {read.isPending && (
          <p className="text-muted-foreground mt-3 text-sm">Isso leva alguns segundos.</p>
        )}

        {read.error && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>{read.error.message}</AlertDescription>
          </Alert>
        )}

        {photos.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3">
            {photos.map((photo, index) => (
              <li key={photo.url}>
                <a
                  href={photo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:bg-muted/60 flex items-center gap-3 rounded-lg border p-2 pr-3 text-sm transition-colors"
                  title="Abrir a foto para conferir"
                >
                  <img src={photo.url} alt="" className="size-12 rounded object-cover" />
                  <span className="leading-tight">
                    <span className="block font-medium">Foto {index + 1}</span>
                    <span className="text-muted-foreground text-xs">{photo.summary}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {warnings.length > 0 && !read.isPending && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <p className="flex items-center gap-2 font-medium text-amber-800 dark:text-amber-200">
              <TriangleAlert className="size-4 shrink-0" /> Confira antes de salvar
            </p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-9 text-amber-900 dark:text-amber-100">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
