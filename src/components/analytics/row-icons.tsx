import {
  CircleHelp,
  Compass,
  Globe,
  Mail,
  Megaphone,
  Monitor,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Tablet,
  BadgeDollarSign,
  type LucideIcon,
} from "lucide-react"

const icons: Record<string, LucideIcon> = {
  // Channels
  Search,
  Social: Share2,
  "AI assistants": Sparkles,
  Email: Mail,
  "Paid ads": BadgeDollarSign,
  Campaigns: Megaphone,
  "Other websites": Globe,
  "Direct or unknown": Compass,
  // Devices
  Phone: Smartphone,
  Tablet,
  Computer: Monitor,
  // Operating systems, by the device they run on
  iOS: Smartphone,
  Android: Smartphone,
  iPadOS: Tablet,
  macOS: Monitor,
  Windows: Monitor,
  ChromeOS: Monitor,
  Linux: Monitor,
}

/** The icon for a channel, device or operating system. */
export function rowIcon(name: string) {
  const Icon = icons[name] ?? CircleHelp
  return <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
}

/** The flag for a two-letter country code. */
export function countryIcon(code: string) {
  if (!/^[A-Z]{2}$/.test(code) || code === "XX")
    return <Globe aria-hidden="true" className="size-4 text-muted-foreground" />

  // A flag is its code written in regional indicator letters.
  const flag = String.fromCodePoint(...Array.from(code, (letter) => letter.charCodeAt(0) + 127_397))
  return <span aria-hidden="true">{flag}</span>
}
