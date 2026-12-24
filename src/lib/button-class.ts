const press =
  "cursor-pointer transition duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50"

const pill = `${press} inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full text-sm`

export const primaryButton = `${pill} bg-brand px-6 font-medium text-white hover:-translate-y-0.5 hover:bg-brand/90 hover:shadow-lg hover:shadow-brand/30 active:translate-y-0 active:shadow-none`
export const dangerButton = `${pill} bg-red-600 px-6 font-medium text-white hover:-translate-y-0.5 hover:bg-red-700 hover:shadow-lg hover:shadow-red-600/30 active:translate-y-0 active:shadow-none`
export const secondaryButton = `${pill} border border-border/60 bg-white px-6 hover:border-foreground hover:bg-card`
export const quietButton = `${pill} px-4 hover:bg-secondary`
export const smallButton = `${press} inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium`
export const iconButton = `${press} flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground active:scale-90 disabled:opacity-30`
export const trashButton = `${press} flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-50 hover:text-red-700 active:scale-90`
