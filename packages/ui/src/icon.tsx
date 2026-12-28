import type { SVGProps } from 'react'
import { additionalGlyphs } from './icon-glyphs'
export { iconCatalog, type IconGroup, type IconMeta } from './icon-catalog'

const shapes = {
  plus: 'M4 12H20M12 4V20',
  minus: 'M4 12H20',
  close: 'M5 5L19 19M19 5L5 19',
  check: 'M3 12L9 18L21 6',
  search: 'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  down: 'M5 9L12 16L19 9',
  up: 'M5 15L12 8L19 15',
  menu: 'M3 5H21M3 12H21M3 19H21',
  grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  list: 'M3 5h1M3 12h1M3 19h1M9 5H21M9 12H21M9 19H21',
  globe: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  moon: 'M10 2A10 10 0 1 0 22 14A9 9 0 0 1 10 2Z',
  sun: 'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1 1M19 19l1 1M4 20l1-1M19 5l1-1',
  system: 'M2 4H22V17H2ZM8 21H16M12 17V21',
  copy: 'M9 8H21V22H9ZM15 5V2H3V16H6',
  edit: 'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',
  trash: 'M3 6H21M9 6V3H15V6M5 6L7 21H17L19 6M10 10V17M14 10V17',
  star: 'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
  send: 'M2 10L22 2L15 22L11 13ZM11 13L22 2',
  stop: 'M5 5H19V19H5Z',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  book: 'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21',
  heart: 'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',
  download: 'M12 2V15M6 9L12 15L18 9M3 16V21H21V16',
  upload: 'M12 16V3M6 9L12 3L18 9M3 16V21H21V16',
  spark: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2ZM19 2v5M16.5 4.5h5',
  info: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 11V17M12 7V7.1',
  calendar: 'M3 5H21V21H3ZM7 2V8M17 2V8M3 11H21',
  folder: 'M2 5H10L12 8H22V20H2Z',
  code: 'M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21',
  filter: 'M3 4H21L14 12V19L10 21V12Z',
  more: 'M4 12h.1M12 12h.1M20 12h.1',
  arrow: 'M3 12H21M14 5L21 12L14 19',
  link: 'M9 14L15 8M6 11L4 13Q-1 18 4 21Q7 23 10 20L13 17M11 7L14 4Q18 0 21 4Q24 8 18 13',
  ...additionalGlyphs,
  file: 'M5 2H14L20 8V22H5ZM14 2V8H20M9 13H16M9 17H14',
}
export type IconName = keyof typeof shapes
export const iconNames = Object.keys(shapes) as IconName[]
export function Icon({
  name,
  size = 18,
  ...props
}: Omit<SVGProps<SVGSVGElement>, 'name'> & { name: IconName; size?: number }) {
  const labelled = props['aria-label'] || props['aria-labelledby']
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 4 : 1.9}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden={labelled ? undefined : true}
      role={labelled ? 'img' : undefined}
      {...props}
    >
      <path d={shapes[name]} />
    </svg>
  )
}
