import type { SVGProps } from 'react'

type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number }

function glyph(d: string) {
  return function JournalGlyph({ size = 18, ...props }: GlyphProps) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinejoin="round"
        strokeLinecap="round"
        {...props}
      >
        <path d={d} />
      </svg>
    )
  }
}
const rim = 'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2Z'
export const CircleCheck = glyph(rim + 'M6.9 12L10.5 15.7 17.6 8.7')
export const CircleAlert = glyph(rim + 'M12 6.5V13M12 16V16.8')
export const CircleStop = glyph(rim + 'M8.4 8.4H15.6V15.6H8.4Z')
export const ArrowRight = glyph('M2.5 12H21M14 5L21 12 14 19')
export const ArrowUp = glyph('M12 21V3M5 10L12 3 19 10')
export const ChevronRight = glyph('M9 5L16 12 9 19')
export const ExternalLink = glyph('M10 4H4L3 5V20L4 21H19L20 20V14 M12 12L21 3M13 3H21V11')
export const FileText = glyph('M5 2H14L19 7V22H5ZM14 2V7H19M8.5 12H15.5M8.5 16H13')
export const Hourglass = glyph(
  'M4 3H20M4 21H20M6 3C6 10 12 10 12 12S6 14 6 21M18 3C18 10 12 10 12 12S18 14 18 21M9 7H15M9 18L12 16 15 18',
)
export const MessageCircle = glyph(
  'M3 20L4.4 16C0 9 5 3 12 3C24 3 25 19 12 19Q9 19 7 18Z M8 10H16M8 13H13',
)
export const Quote = glyph('M10 5Q3 5 3 12V18H10V11H6Q6 8 10 8ZM21 5Q14 5 14 12V18H21V11H17Q17 8 21 8Z')
export const Sparkles = glyph(
  'M10 3Q11 11 18 12Q11 13 10 21Q9 13 2 12Q9 11 10 3ZM19 2V8M16 5H22M19 17V21M17 19H21',
)
const vote = 'M3 10H6V21H3ZM6 10C11 10 10 2 13 2Q16 2 14 9H20Q22 9 21 13L19 19Q18 21 16 21H6Z'
export const ThumbsUp = glyph(vote)
export function ThumbsDown(props: GlyphProps) {
  return <ThumbsUp {...props} style={{ ...props.style, transform: 'rotate(180deg)' }} />
}
export const X = glyph('M5 5L19 19M19 5L5 19')
export const Star = glyph('M12 2L15 9 22 10 17 15 18.5 22 12 18 5.5 22 7 15 2 10 9 9Z')
export const Gift = glyph(
  'M2 8H22V12H2ZM4 12V21H20V12M12 8V21M12 8C13 -1 22 2 18 6Q16 8 12 8C11 -1 2 2 6 6Q8 8 12 8Z',
)
export const Lock = glyph('M5 10H19V21H5ZM8 10V7C8 1 16 1 16 7V10M12 14V17')
export const Map = glyph('M2 5L9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22')
export const Bookmark = glyph('M5 3H19V22L12 16 5 22Z')
export const Book = glyph('M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21')
export const Shield = glyph(
  'M12 2Q16 5 21 5C21 15 17 20 12 22C7 20 3 15 3 5Q8 5 12 2ZM12 7L15 12 12 17 9 12Z',
)
