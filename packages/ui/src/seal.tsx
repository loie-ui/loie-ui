import { useId, type SVGProps } from 'react'
import { useTheme, themePacks, type ThemeName } from './provider'
const gems = {
  clover: [
    '#ffb47b',
    '#e93c21',
    '#8a1018',
    'M32 2C37 12 54 4 55 20Q65 30 55 43Q55 55 40 55L32 63L24 55Q8 55 9 43Q-1 30 9 20Q11 8 24 10Z',
  ],
  lyre: [
    '#afffe7',
    '#03b99f',
    '#014941',
    'M32 2Q40 13 46 12L61 7Q62 26 55 31L60 33L43 49L32 62L21 49L4 33L9 31Q2 24 3 7L18 12Q25 13 32 2Z',
  ],
  amber: ['#fff5a9', '#f4a00e', '#783407', 'M32 1L58 16V47L32 63L6 47V16Z'],
  cloudbell: [
    '#ceffff',
    '#6faceb',
    '#343592',
    'M32 1L42 11Q59 7 54 21Q68 32 54 42Q59 54 42 53L32 63L22 53Q5 54 10 42Q-4 32 10 21Q5 7 22 11Z',
  ],
  sakura: [
    '#f2f7ff',
    '#769de5',
    '#1c4084',
    'M32 3L42 13L60 9L54 26L61 39L46 46L42 58L32 53L22 58L18 46L3 39L10 26L4 9L22 13Z',
  ],
  verdant: [
    '#eeff9a',
    '#8bb929',
    '#26641e',
    'M32 1Q42 7 45 13Q51 10 60 10Q61 23 55 30Q62 33 61 46Q49 45 45 52Q39 59 32 63Q25 59 19 52Q15 45 3 46Q2 33 9 30Q3 23 4 10Q13 10 19 13Q22 7 32 1Z',
  ],
  thunder: [
    '#ffedff',
    '#a673f3',
    '#4c2388',
    'M32 1L46 12L56 6L53 20L62 25L56 34L60 45L48 46L43 55L39 53L32 63L25 53L21 55L16 46L4 45L8 34L2 25L11 20L8 6L18 12Z',
  ],
  tide: [
    '#c3f9ff',
    '#169ee2',
    '#063d97',
    'M32 2Q37 8 43 13L56 7L53 23C70 26 60 45 53 43Q48 55 39 55L32 62L25 55Q16 55 11 43C4 45 -6 26 11 23L8 7L21 13Q27 8 32 2Z',
  ],
}
export type ElementSealProps = Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> & {
  theme?: ThemeName
  size?: number
  label?: string
}
export function ElementSeal({ theme, size = 40, label, ...props }: ElementSealProps) {
  const { theme: base, emblem: current, material } = useTheme(),
    id = 'au' + useId().replace(/[^a-zA-Z0-9_-]/g, ''),
    pack = theme ? themePacks[theme] : current,
    variant = pack ? pack.id : (theme ?? (material === 'wave' ? 'tide' : base))
  const named = label || props['aria-label'] || props['aria-labelledby']
  if (variant === 'neutral')
    return (
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        aria-hidden={named ? undefined : true}
        role={named ? 'img' : undefined}
        aria-label={label}
        {...props}
      >
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="16"
          fill="#284879"
          stroke="#9bb5df"
          strokeWidth="2"
        />
        <path d="M16 19h32v6H16zm0 11h10v15H16zm15 0h17v15H31z" fill="#edf5ff" />
      </svg>
    )
  const [light, mid, deep, shape] = pack ? [...pack.gem, pack.frame] : gems[variant as keyof typeof gems]
  const frost = variant === 'cloudbell'
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden={named ? undefined : true}
      role={named ? 'img' : undefined}
      aria-label={label}
      {...props}
    >
      <defs>
        <linearGradient id={id + 'm'} x2=".25" y2="1">
          <stop stopColor="#fff2bf" />
          <stop offset=".32" stopColor="#b67528" />
          <stop offset=".48" stopColor="#fff4b6" />
          <stop offset=".77" stopColor="#ce8830" />
          <stop offset="1" stopColor="#703b14" />
        </linearGradient>
        <radialGradient id={id + 'g'} cx=".36" cy=".23" r=".78">
          <stop stopColor={light} />
          <stop offset=".5" stopColor={mid} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
      </defs>
      <path d={shape} fill={'url(#' + id + 'm)'} stroke="#86511d" strokeWidth="1.3" />
      <path
        d={shape}
        transform="translate(32 32) scale(.82) translate(-32 -32)"
        fill={deep}
        stroke="#fff0b4"
        strokeWidth="1.5"
      />
      <circle
        cx="32"
        cy="31"
        r="21"
        fill={'url(#' + id + 'g)'}
        stroke={'url(#' + id + 'm)'}
        strokeWidth="3"
      />
      <path fill="#fff" opacity=".32" d="M15 28Q19 12 38 14L32 18L24 20Z" />
      {pack && <path fill="#fffde9" d={pack.glyph} fillRule="evenodd" />}
      <g fill="#ffffe9" stroke="#ffffef" strokeLinejoin="round">
        {variant === 'clover' && (
          <path
            stroke="none"
            d="M32 14C36 24 22 25 28 34Q30 28 35 27Q37 26 38 22C53 42 30 53 21 39Q17 32 24 26Q22 31 25 32Q21 24 32 14ZM33 33Q23 41 33 44Q39 43 33 33"
            fillRule="evenodd"
          />
        )}
        {variant === 'lyre' &&
          [0, 120, 240].map((a) => (
            <path
              key={a}
              transform={'rotate(' + a + ' 32 31)'}
              d="M32 30C31 16 47 18 44 25C42 29 38 26 40 24Q36 22 32 30Z"
            />
          ))}
        {variant === 'amber' && (
          <path fill="none" strokeWidth="3" d="M32 16L47 31L32 46L17 31ZM24 38L39 23M32 31L38 37" />
        )}
        {variant === 'verdant' && (
          <>
            <path
              stroke="none"
              fillRule="evenodd"
              d="M32 14Q44 26 32 34Q20 26 32 14ZM32 20L30 26L32 31L34 26ZM17 25Q31 25 30 40Q18 40 17 25ZM21 30L27 37L25 32ZM47 25Q33 25 34 40Q46 40 47 25ZM43 30L37 37L39 32Z"
            />
            <path fill="none" strokeWidth="2.6" d="M32 31V46M29 39L32 41L35 39" />
          </>
        )}
        {variant === 'thunder' && (
          <>
            <path d="M34 16L20 33L30 32L26 47L44 26L33 28L38 16Z" />
            <path fill="none" strokeWidth="2" d="M19 29L25 22M44 32L37 40" />
          </>
        )}
        {variant === 'tide' && (
          <>
            <path
              fillRule="evenodd"
              d="M32 14C30 22 20 27 20 35A12 12 0 0 0 44 35C44 27 34 22 32 14ZM32 21C30 26 24 30 24 35A8 8 0 0 0 40 35C40 30 34 26 32 21Z"
            />
            <path d="M27 34Q30 37 34 34L38 33Q38 40 32 40Q27 40 27 34Z" />
          </>
        )}
        {variant === 'sakura' && (
          <g>
            {Array.from({ length: 5 }, (_, i) => (
              <path
                key={i}
                transform={'rotate(' + i * 72 + ' 32 31)'}
                d="M32 29 Q21 21 29 16 L32 19 L35 16 Q43 21 32 29"
                fill="#fff1f5"
                stroke="#ffc6dd"
              />
            ))}
            <circle cx="32" cy="31" r="4" fill="#ff98bd" />
          </g>
        )}
        {frost &&
          [0, 60, 120, 180, 240, 300].map((a) => (
            <path
              key={a}
              transform={'rotate(' + a + ' 32 31)'}
              d="M32 16V31M27 20L32 25L37 20M32 26L36 29"
              fill="none"
              strokeWidth="1.9"
            />
          ))}
      </g>
      <path
        d="M28 54L32 50L36 54L32 59Z"
        fill={variant === 'sakura' ? '#ff8dae' : mid}
        stroke="#fff4b3"
      />
    </svg>
  )
}
export function Charm() {
  const { theme: base, emblem: pack, material } = useTheme()
  const theme = material === 'wave' ? 'tide' : base
  return (
    <span aria-hidden="true" className="au-charm">
      {pack ? (
        <svg viewBox="0 0 64 64">
          <path
            fill="var(--au-primary)"
            stroke="var(--au-gold)"
            strokeWidth="2"
            strokeLinejoin="round"
            d={pack.charm}
          />
          <path d={pack.glyph} fill="var(--au-on-primary)" fillRule="evenodd" />
        </svg>
      ) : theme === 'verdant' ? (
        <svg viewBox="0 0 60 60">
          <path
            d="M3 4Q18 14 30 6Q42 14 57 4L46 25L30 42L14 25Z"
            fill="#ffffea"
            stroke="#a98139"
            strokeWidth="1.4"
          />
          <g fill="#88b73b" stroke="#38601e" strokeWidth="1.25" strokeLinejoin="round">
            <path d="M27 29C11 27 6 14 3 4Q25 6 27 29Z" />
            <path d="M33 29C49 27 54 14 57 4Q35 6 33 29Z" />
            <path d="M30 1Q44 14 30 28Q16 14 30 1Z" fill="#e2ef84" />
            <path
              d="M30 25L39 37Q38 47 30 56Q22 47 21 37Z"
              fill="#427928"
              stroke="#b78632"
              strokeWidth="2"
            />
          </g>
          <path
            d="M9 10L26 28M14 16H19M51 10L34 28M46 16H41M30 7V27"
            fill="none"
            stroke="#fbffd3"
            strokeWidth="1.5"
          />
          <path d="M30 31L36 38L30 51L24 38Z" fill="#a9df58" />
          <path d="M30 32L34 38L30 46L27 38Z" fill="#f1fca4" />
          <circle cx="30" cy="27" r="4.25" fill="#ffe895" stroke="#996822" strokeWidth="1.5" />
        </svg>
      ) : theme === 'thunder' ? (
        <svg viewBox="0 0 58 76">
          <g strokeLinejoin="round">
            <path
              d="M21 19L10 4L26 11L29 2L32 11L48 4L37 19Z"
              fill="#edbc66"
              stroke="#976133"
              strokeWidth="1.4"
            />
            <path d="M6 9L51 29L53 25L8 7ZM52 8L7 29L5 25L48 6Z" fill="#ffdf93" stroke="#aa712f" />
            <path d="M27 32L19 67L25 71L29 73L35 69L39 64L31 32Z" fill="#5e3697" />
            <path d="M29 39L23 69M30 39L34 68M29 39V72" fill="none" stroke="#bb8ffa" strokeWidth="2.2" />
            <path d="M29 7L42 20L29 36L16 20Z" fill="#482580" stroke="#ffd280" strokeWidth="2.8" />
            <path d="M29 11L38 20L29 30L20 20Z" fill="#b088fa" />
            <path d="M29 11L32 20L29 30L26 20Z" fill="#fff6ff" />
            <rect x="24.5" y="34" width="9" height="6" rx="2" fill="#ffe6a1" stroke="#a56e32" />
          </g>
        </svg>
      ) : theme === 'tide' ? (
        <svg viewBox="0 0 68 67">
          <path
            d="M17 17L6 49L18 45L22 57L34 25L46 57L50 45L62 49L51 17Z"
            fill="#154e92"
            stroke="#093362"
            strokeWidth="1.5"
          />
          <path d="M23 25L16 42M45 25L52 42" stroke="#7bdbff" strokeWidth="2" />
          <path
            d="M34 3L45 16L55 8L52 24Q34 32 16 24L13 8L23 16Z"
            fill="#15478b"
            stroke="#c89033"
            strokeWidth="2.5"
          />
          <path d="M34 9L39 18L34 23L29 18Z" fill="#f5fdff" stroke="#f4c66b" strokeWidth="1.7" />
          <path
            d="M8 22Q31 30 60 22"
            fill="none"
            stroke="#e9c272"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <g stroke="#b28233" fill="#fbfded" strokeWidth="1.3">
            <circle cx="13" cy="8" r="3.4" />
            <circle cx="55" cy="8" r="3.4" />
            <circle cx="34" cy="4" r="3.3" />
          </g>
          <path
            d="M34 28C31 35 21 43 22 51A12 12 0 0 0 46 51C47 43 37 35 34 28Z"
            fill="#1165b8"
            stroke="#e7b146"
            strokeWidth="2.6"
          />
          <path d="M34 34C32 40 25 46 26 51A8 8 0 0 0 42 51Q41 57 34 54Q27 51 34 34Z" fill="#62d9ff" />
          <ellipse cx="38" cy="46" rx="2" ry="3" fill="white" transform="rotate(-26 38 46)" />
        </svg>
      ) : theme === 'sakura' ? (
        <svg viewBox="0 0 90 58">
          <path fill="#33589b" d="M0 0H14L45 14L76 0H90L45 23Z" />
          <path d="M5 0L45 19L85 0" stroke="white" strokeWidth="2" fill="none" />
          <g fill="#ea7d9b" stroke="#af425f">
            <path d="M45 17L21 9Q13 7 17 30L39 23L24 51L34 47L39 54L45 23L54 54L59 47L67 51L50 23L73 30Q77 7 68 9Z" />
          </g>
          <circle cx="45" cy="20" r="6" fill="#e9bb64" stroke="#fff4b1" />
        </svg>
      ) : theme === 'cloudbell' ? (
        <svg viewBox="0 0 44 66">
          <path stroke="#a52f20" fill="none" strokeWidth="3" d="M12 0Q22 20 32 0M22 9V21" />
          <path fill="#39489d" d="M21 33L15 63L23 65L31 61L23 33Z" />
          <path
            fill="#dfaf50"
            stroke="#855522"
            strokeWidth="2"
            d="M8 33Q13 28 13 22Q22 5 31 22Q31 28 36 33ZM20 36H24V40H20Z"
          />
          <path stroke="#fff1ab" d="M14 27H30" />
        </svg>
      ) : (
        <ElementSeal size={32} />
      )}
    </span>
  )
}
