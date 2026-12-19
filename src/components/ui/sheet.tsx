import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Side drawer (mobile menu). Built on the same dialog as the modals: focus trap, Esc and backdrop close. */
function Sheet(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger(props: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetContent({
  className,
  children,
  side = 'left',
  title,
  ...props
}: DialogPrimitive.Popup.Props & { side?: 'left' | 'right'; title: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/50 duration-200 supports-backdrop-filter:backdrop-blur-xs" />
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        className={cn(
          'bg-sidebar text-sidebar-foreground fixed inset-y-0 z-50 flex w-[min(20rem,calc(100%-3rem))] flex-col shadow-2xl outline-none duration-200',
          'data-open:animate-in data-closed:animate-out',
          side === 'left'
            ? 'data-open:slide-in-from-left data-closed:slide-out-to-left left-0 border-r'
            : 'data-open:slide-in-from-right data-closed:slide-out-to-right right-0 border-l',
          className,
        )}
        {...props}
      >
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        {children}
        <DialogPrimitive.Close
          render={
            <Button variant="ghost" size="icon-lg" className="absolute top-3 right-3" aria-label="Fechar menu" />
          }
        >
          <XIcon />
        </DialogPrimitive.Close>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

export { Sheet, SheetContent, SheetTrigger }
