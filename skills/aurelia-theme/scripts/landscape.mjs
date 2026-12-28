// Alpine night mail. The same drawing works as an autonomous SVG or an <img>.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const stamp = (id, x, y, scale = 1, turn = 0) =>
  `<use href="#${id}" transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})"/>`
const gradient = (id, colors, direction = 'x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${direction}>${repeat(
    colors.length,
    (i) => `<stop offset="${(i / (colors.length - 1)).toFixed(3)}" stop-color="${colors[i]}"/>`,
  )}</linearGradient>`

function hex(value) {
  if (typeof value !== 'string' || !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value)) {
    throw new TypeError('Expected an RGB hex color')
  }
  return value.length === 4 ? value.replace(/[\da-f]/gi, '$&$&') : value
}

function outline(value) {
  // Only path data can enter a d attribute. No attribute delimiters, markup or URLs.
  if (
    typeof value !== 'string' ||
    value.length > 8192 ||
    !/^\s*[Mm][MmLlHhVvCcSsQqTtAaZzEe\d,.\s+-]+$/.test(value)
  ) {
    throw new TypeError('Expected SVG path data')
  }
  return value
}

function mix(a, b, t) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) => {
        const from = parseInt(a.slice(i, i + 2), 16)
        const to = parseInt(b.slice(i, i + 2), 16)
        return Math.round(from + t * (to - from))
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}

const motes = {
  leaf: 'M-14 12Q-15 -6 14 -12Q14 9 -14 12M-14 12L6 -6',
  feather: 'M-15 13Q-10 -8 15 -13L10 -3L4 -1L8 0Q2 9 -10 10ZM-15 13L6 -5',
  ginkgo: 'M-10 14Q-6 2 -16 -6Q-9 -16 1 -13L1 -6L6 -13Q16 -9 17 -2Q4 -2 -10 14',
  crystal: 'M0 -14L3 -5L12 -7L6 0L12 7L3 5L0 14L-3 5L-12 7L-6 0L-12 -7L-3 -5Z',
  petal: 'M-11 10Q-14 -5 6 -13L6 -6L14 -9Q10 10 -11 10',
  bubble: 'M-11 0A11 11 0 1 0 11 0A11 11 0 1 0 -11 0M-7 -2Q-6 -6 -2 -7',
  firefly: 'M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16',
}

export function landscape(theme, mode) {
  const { id, effect, gem } = theme
  if (mode !== 'light' && mode !== 'dark') throw new TypeError('Expected light or dark')
  if (
    typeof id !== 'string' ||
    !/^[a-z0-9_-]{1,128}$/i.test(id) ||
    typeof effect !== 'string' ||
    !Object.hasOwn(motes, effect) ||
    !Array.isArray(gem) ||
    gem.length !== 3
  )
    throw new TypeError('Invalid theme art')
  const frame = outline(theme.frame),
    glyph = outline(theme.glyph)
  const [glint, jewel, depth] = [hex(gem[0]), hex(gem[1]), hex(gem[2])]
  const p = theme[mode],
    night = mode === 'dark'
  const paper = hex(p.bg),
    milk = hex(p.surface),
    accent = hex(p.accent)
  const primary = hex(p.primary),
    gold = hex(p.gold),
    tint = hex(p.soft)
  const ink = mix('#10182c', depth, 0.43)
  const pine = mix(ink, primary, night ? 0.08 : 0.28)
  const forest = mix(pine, accent, night ? 0.16 : 0.36)
  const sun = night ? '#fff5c8' : '#fffce8'
  const lamp = night ? '#ffda79' : '#fff3bb'
  const mist = night ? mix('#ffc99a', accent, 0.57) : mix('#ffefc9', tint, 0.4)
  const zenith = night ? mix('#091238', paper, 0.56) : mix('#75c7ee', accent, 0.31)
  const cloud = night ? mix(zenith, accent, 0.34) : sun
  const gilding = mix('#ffbe56', gold, 0.25)
  const brass = mix('#8c451a', gold, 0.19)
  const frost = night ? mix(accent, sun, 0.35) : '#fffdf1'
  const ridge = night ? mix(ink, accent, 0.48) : mix(zenith, primary, 0.36)
  const rock = night ? mix(ink, accent, 0.23) : mix(ridge, ink, 0.34)
  const train = mix('#be4126', accent, 0.27)

  // Seed only the placement, so switching modes preserves the composition.
  let seed = 17
  for (const ch of id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0
  function pick(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * limit)
  }
  const grove = (x, y, step, count, height, color) =>
    `<g fill="${color}">${repeat(count, (i) =>
      stamp('fir', x + i * step + pick(7), y + pick(12), (height + pick(height)) / 100),
    )}</g>`
  function constellation(points) {
    return `<path d="M${points.join(' ')}" fill="none" stroke="${sun}" stroke-width="1.5" opacity=".65"/>
      ${points
        .map(([x, y], i) =>
          i % 3 === 0
            ? stamp('flash', x, y, 0.72)
            : `<circle cx="${x}" cy="${y}" r="3.5" fill="${sun}"/>`,
        )
        .join('')}`
  }

  const paints = `
    ${gradient('sky', [zenith, night ? mix(paper, accent, 0.35) : mix(zenith, milk, 0.45), mist, paper, paper])}
    ${gradient('lake', [ridge, mist, night ? ink : zenith])}
    ${gradient('slope', [ridge, mix(ridge, mist, 0.57)])}
    ${gradient('wood', [rock, mix(rock, accent, 0.27)])}
    ${gradient('gold', [sun, gilding, brass, '#fff8be', gilding, brass], 'x2=".33" y2=".96"')}
    ${gradient('ribbon', [jewel, depth, jewel, glint, jewel, depth], 'x2=".94" y2=".26"')}
    ${gradient('gem', [glint, jewel, depth, jewel], 'x2=".4" y2=".98"')}
    ${gradient('dial', [pine, ink, forest], 'x2=".32" y2=".96"')}
    <linearGradient id="margin">
      <stop stop-color="${paper}"/><stop offset=".21" stop-color="${paper}" stop-opacity=".97"/>
      <stop offset=".31" stop-color="${paper}" stop-opacity=".83"/>
      <stop offset=".401" stop-color="${paper}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="halo">
      <stop stop-color="${lamp}" stop-opacity=".9"/>
      <stop offset=".3" stop-color="${lamp}" stop-opacity=".35"/>
      <stop offset="1" stop-color="${sun}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse">
      <path d="M0 0h1v1H0zM4 4h1v1H4z" fill="${ink}" opacity=".14"/>
    </pattern>`
  const details = `
    <g id="flash" fill="${sun}">
      <circle r="36" fill="url(#halo)" opacity=".74"/>
      <path d="M0 -22Q1 -1 15 0Q1 1 0 22Q-1 1 -15 0Q-1 -1 0 -22"/>
    </g>
    <path id="mote" d="${motes[effect]}" fill="${effect === 'bubble' ? 'none' : glint}" stroke="${sun}" stroke-width="1.6"/>
    <path id="fir" d="M-3 0v-11l-21 2 13 -17 -10 3 12 -19 -8 3 11 -21 -6 3 12 -43 12 43 -6 -3 11 21 -8 -3 12 19 -10 -3 13 17 -21 -2v11Z"/>
    <g id="wisp">
      <path fill="${cloud}" d="M0 0Q45 -8 82 -9Q107 -27 134 -20Q153 -48 184 -39C204 -96 285 -86 296 -41Q335 -47 359 -15L480 0Z"/>
      <path fill="${frost}" opacity=".63" d="M130 -19Q153 -48 184 -39C204 -96 285 -86 296 -41Q335 -47 359 -15Q331 -37 292 -32C274 -62 218 -83 187 -35Q151 -36 130 -19M50 7H334L91 11Z"/>
    </g>
    <g id="petal">
      <path d="M-5 3C-28 -17 -3 -43 0 -32C8 -43 25 -12 5 3Z" fill="${sun}"/>
      <path d="M-3 0L-6 -17L0 -6L6 -17L2 2Z" fill="${accent}" opacity=".68"/>
    </g>
    <g id="blossom">
      ${repeat(5, (i) => stamp('petal', 0, 0, 1, i * 72))}
      <circle r="9" fill="${gilding}"/><circle cy="-2" r="5" fill="${lamp}"/>
    </g>
    <g id="spray">
      <path d="M0 0Q6 -65 53 -120" fill="none" stroke="${forest}" stroke-width="4"/>
      ${repeat(
        4,
        (
          i,
        ) => `<g transform="translate(${[2, 8, 18, 30][i]} ${-11 - 24 * i}) rotate(${i * 8}) scale(${1 - i * 0.1})">
        <path d="M0 0Q-31 -9 -36 -60Q-6 -52 0 0M2 -7Q14 -48 60 -42Q37 -5 2 -7"/>
        <path d="M0 0Q-4 -49 -36 -60ZM2 -7Q14 -48 60 -42Z" fill="${glint}" opacity=".32"/>
      </g>`,
      )}
    </g>`

  const sky = `
    <path fill="url(#sky)" d="M0 0H2160V720H0Z"/>
    <circle cx="1117" cy="215" r="280" fill="url(#halo)"/>
    <g fill="none" stroke="${sun}" opacity=".58">
      <circle cx="1117" cy="215" r="103"/><circle cx="1117" cy="215" r="117" stroke-dasharray="2 8"/>
      <path d="M762 262Q1241 -48 1781 60T2190 95M1150 281Q1345 -30 1610 -155"/>
    </g>
    <g fill="${sun}">${
      night
        ? '<path d="M1101 141A76 76 0 1 0 1188 241A68 68 0 0 1 1101 141"/>'
        : '<circle cx="1117" cy="215" r="76"/>'
    }
      ${repeat(84, () => `<circle cx="${552 + pick(1608)}" cy="${pick(330)}" r="${1 + pick(5) / 4}"/>`)}
    </g>
    ${constellation([
      [683, 148],
      [734, 124],
      [822, 143],
      [850, 65],
      [972, 95],
    ])}
    ${constellation([
      [1222, 146],
      [1300, 108],
      [1330, 31],
      [1400, 93],
      [1434, 167],
    ])}
    ${constellation([
      [1932, 236],
      [1986, 190],
      [2030, 233],
      [2114, 180],
    ])}
    <g opacity="${night ? 0.54 : 0.93}">
      ${stamp('wisp', 420, 232, 1.24)}${stamp('wisp', 781, 271, 0.78)}
      ${stamp('wisp', 1153, 230, 0.63)}${stamp('wisp', 1770, 326, 1.37)}
      <path d="M542 169L800 157L754 164ZM920 254L1157 236L1192 240ZM1110 266L1354 250L1240 264Z" fill="${cloud}"/>
    </g>
    <g stroke="${pine}" fill="none" stroke-width="3" opacity=".8">
      <path d="M981 165q13 -4 20 8q8 -14 25 -13M947 181q10 -3 16 6q5 -10 17 -10M1003 199q10 -3 15 5q5 -10 16 -10"/>
    </g>`
  const valley = `
    <path fill="url(#slope)" d="M0 426L360 315L557 394L742 286L810 329L860 302L942 337L1014 307L1082 342L1169 302L1208 311L1321 235L1391 293L1433 289L1490 320L1600 255L1720 313L1810 285L1922 365L2028 267L2160 339V576H0Z"/>
    <path fill="${ridge}" opacity=".8" d="M1321 235L1295 298L1313 288L1232 386L1475 393L1391 293ZM742 286L711 375L810 329ZM2028 267L1922 365L2050 410L2005 336Z"/>
    <path fill="${frost}" opacity=".95" d="M1234 294L1321 235L1391 293L1347 276L1356 293L1316 260L1296 291L1299 273L1268 306L1274 286ZM685 319L742 286L810 329L752 306L759 323L740 303L728 319L726 305ZM1981 310L2028 267L2095 304L2033 283L2048 304L2018 287Z"/>
    <path fill="url(#wood)" d="M0 457Q397 405 629 346T996 362T1314 356Q1479 267 1717 399Q1938 381 2160 284V540H0Z"/>
    <path d="M575 390Q812 280 1084 408Q1293 300 1455 327Q1256 326 1084 427Q780 292 575 390" fill="${mist}" opacity=".34"/>
    <path d="M0 443Q624 371 924 433T1449 396T2160 433V720H0Z" fill="url(#lake)"/>
    <g fill="${lamp}" opacity=".68">${repeat(64, () => `<path d="M${622 + pick(1214)} ${445 + pick(220)}h${20 + pick(118)}l-23 2Z"/>`)}</g>
    ${grove(673, 431, 13, 25, 44, rock)}${grove(1288, 425, 11, 27, 44, rock)}
    <path d="M0 400Q651 316 917 416T1412 392Q1732 301 2160 361V494H1630Q1400 456 1236 476Q1110 486 901 450H0Z" fill="${rock}" opacity=".9"/>
    <path d="M1096 464L1369 448L1335 461L1485 467L1136 477L1240 470Z" fill="${mist}" opacity=".68"/>`

  const railway = `
    <g id="span">
      <path d="M-16 138H16L19 146L5 149L17 155L4 167L28 170L8 174L13 186L-12 189L-5 174L-24 171L-10 164L-19 153Z" fill="${pine}" opacity=".55"/>
      <path d="M-19 137H19V144H-19Z" fill="${ink}"/>
      <path d="M-55 145L47 144L-18 148ZM-17 156H57L15 159ZM-62 164H22L-6 166Z" fill="${lamp}" opacity=".68"/>
      <path d="M0 0H127V138H110V78A47 47 0 0 0 16 78V138H0Z" fill="${pine}"/>
      <path d="M0 10H127V127H117V76A54 54 0 0 0 9 76V127H0Z" fill="${rock}"/>
      <path d="M10 109V76A53 53 0 0 1 116 76M-1 15H127" stroke="${mist}" stroke-width="3" opacity=".77" fill="none"/>
      <path d="M55 20H71L68 36H58Z" fill="${mist}"/>
    </g>
    <g id="wheel">
      <circle r="11" fill="${ink}" stroke="${gilding}" stroke-width="2"/>
      <path d="M-8 0H8M0 -8V8M-6 -6L6 6M-6 6L6 -6" stroke="${brass}" stroke-width="2"/><circle r="3" fill="${lamp}"/>
    </g>
    <g id="coach">
      <path d="M0 0H137V-42H0Z" fill="${train}"/>
      <rect x="-5" y="-51" width="147" height="11" rx="5" fill="${ink}"/>
      <path d="M0 -40H137V-12H0Z" fill="${tint}"/>
      <path d="M-3 -39H140M0 -9H137M0 -3H137" stroke="${gilding}" stroke-width="2"/>
      ${repeat(7, (i) => `<rect x="${8 + 18 * i}" y="-35" width="13" height="19" rx="2" fill="${lamp}" stroke="${ink}" stroke-width="2"/>`)}
      ${stamp('wheel', 20, 4, 0.72)}${stamp('wheel', 116, 4, 0.72)}
    </g>
    <g id="lantern">
      <path d="M0 0V-81M-10 -69H10L0 -81Z" stroke="${pine}" stroke-width="4"/>
      <path d="M-8 -67H8L5 -51H-5Z" fill="${lamp}" stroke="${ink}" stroke-width="2"/>
      <circle cy="-60" r="26" fill="url(#halo)"/>
    </g>`
  const express = `
    ${repeat(6, (i) => stamp('span', 808 + i * 126, 509))}
    <path d="M737 511H1631" stroke="${ink}" stroke-width="13"/>
    <path d="M737 516H1631" stroke="${gilding}" stroke-width="3"/>
    <path d="M1093 427Q1060 390 1103 386Q1106 358 1140 362C1151 315 1207 348 1220 329Q1265 305 1304 336Q1229 319 1210 366Q1151 363 1138 390Q1087 391 1093 427" fill="${cloud}" opacity=".85"/>
    <g transform="translate(1060 491)">
      ${stamp('coach', 146, 0)}${stamp('coach', 291, 0)}
      <path d="M10 -43H87V-68H133V-5H10Z" fill="${ink}"/>
      <path d="M75 -68H140L128 -77H85ZM16 -75H46L39 -65V-41H23V-65ZM51 -41V-54Q62 -71 73 -54V-41Z" fill="${pine}"/>
      <path d="M16 -72H46M22 -59H40M12 -40H88M12 -23H88" stroke="${gilding}" stroke-width="3"/>
      <path d="M86 -64H132V-8H86ZM7 -12H144V0H-5Z" fill="${train}"/>
      <path d="M93 -58H106V-35H93ZM111 -58H125V-35H111Z" fill="${lamp}"/>
      <path d="M23 -44V-16M68 -44V-16M89 -28H129M0 -6H141" stroke="${gilding}" stroke-width="3"/>
      ${stamp('wheel', 22, 4, 0.77)}${stamp('wheel', 51, -1, 1.32)}${stamp('wheel', 83, -1, 1.32)}${stamp('wheel', 116, -1, 1.32)}
      <path d="M48 3H116" stroke="${frost}" stroke-width="3"/>
      <circle cx="6" cy="-28" r="9" fill="${lamp}" stroke="${brass}" stroke-width="3"/>
      <circle cx="6" cy="-28" r="49" fill="url(#halo)"/>
    </g>`

  const station = `
    ${grove(622, 490, 32, 8, 115, forest)}
    <g transform="translate(894 499)">
      <path d="M-149 0V-80H80V0Z" fill="${mist}"/>
      <path d="M-167 -78L-118 -123H37L99 -78Z" fill="${pine}"/>
      <path d="M-165 -78H98M-150 -17H80" stroke="${gilding}" stroke-width="5"/>
      ${repeat(7, (i) => `<path d="M${-137 + i * 30} -26v-32q10 -12 20 0v32Z" fill="${lamp}" stroke="${pine}" stroke-width="4"/>`)}
      <path d="M-42 0V-142H43V0Z" fill="${cloud}" stroke="${pine}" stroke-width="6"/>
      <path d="M-42 -139H-60Q-11 -172 0 -222Q11 -172 60 -139H42V-132H-42Z" fill="${pine}"/>
      <path d="M-60 -137Q-11 -172 0 -222Q11 -172 60 -137M0 -214V-245M-49 -131H49M-45 -72H45" fill="none" stroke="${gilding}" stroke-width="4"/>
      <path d="M2 -245L40 -239L2 -228Z" fill="${train}"/>
      <circle cy="-104" r="24" fill="${lamp}" stroke="${brass}" stroke-width="6"/>
      <path d="M-10 -111L0 -104V-120M0 -164V-185" stroke="${pine}" stroke-width="4"/>
      <path d="M-23 0V-34A23 23 0 0 1 23 -34V0Z" fill="${lamp}" stroke="${pine}" stroke-width="6"/>
      <path d="M-22 -29H22M0 -29V0M-34 0V-71M34 0V-71" stroke="${pine}" stroke-width="4"/>
    </g>
    ${stamp('lantern', 1005, 499)}${stamp('lantern', 783, 496)}
    <path fill="${pine}" d="M0 490Q266 389 653 477L724 489L834 495H1014L978 534L933 554L892 616L769 697H0Z"/>
    <path fill="${forest}" d="M0 490L648 470L770 500H1003L948 519L900 515Q821 544 678 523L443 594Z"/>
    ${grove(657, 559, 24, 10, 55, pine)}
    ${grove(1801, 575, 31, 15, 128, pine)}
    <path fill="${forest}" d="M0 577Q690 432 1030 614Q770 607 593 720H0ZM1133 720Q1387 542 1547 566Q1785 587 2160 414V720Z"/>
    <path fill="${pine}" d="M0 633Q570 524 928 679L1053 699L1363 625Q1474 609 1556 618Q1771 634 2160 442V720H0Z"/>`

  const metalwork = `
    <g id="arabesque">
      <path fill="url(#gold)" stroke="${brass}" stroke-width="2" d="M-54 -182C-4 -193 -52 -224 -81 -201Q-64 -224 -38 -216Q-18 -212 -11 -194C-14 -220 0 -218 0 -248C0 -218 14 -220 11 -194Q18 -212 38 -216Q64 -224 81 -201C52 -224 4 -193 54 -182Q28 -173 0 -193Q-28 -173 -54 -182Z"/>
      <path d="M0 -224L10 -204L0 -183L-10 -204Z" fill="url(#gem)" stroke="${sun}" stroke-width="2"/>
      <path d="M-40 -181Q0 -147 40 -181Q0 -163 -40 -181Z" fill="${sun}"/>
    </g>
    <g id="plume">
      <path d="M-165 -34Q-234 -28 -316 -129Q-305 -72 -261 -50L-291 -58Q-259 -10 -214 -10L-248 -8Q-210 26 -171 6Z" fill="${frost}" stroke="${gilding}" stroke-width="4"/>
      <path d="M-171 -12Q-250 -14 -300 -100Q-231 -29 -171 -28ZM-193 -5Q-246 -7 -277 -48Q-243 -22 -179 -20Z" fill="url(#gold)"/>
      <path d="M-174 -2C-245 47 -186 83 -186 48Q-206 51 -191 30L-168 21Z" fill="url(#gold)" stroke="${brass}" stroke-width="2"/>
    </g>
    <g id="hour">
      <path d="M0 -175L9 -160L0 -136L-9 -160Z" fill="url(#gold)"/>
      <path d="M0 -169L4 -160L0 -151L-4 -160Z" fill="${jewel}"/>
      <path d="M13 -163Q41 -135 70 -149L42 -139Z" fill="${gilding}"/>
    </g>
    <path id="frame" d="${frame}"/>
    <clipPath id="cut"><path d="${frame}"/></clipPath>`
  const watch = `
    <g fill="none" stroke="${sun}" transform="translate(1664 343) rotate(13)">
      <circle r="282" opacity=".6"/><circle r="268" stroke-width="4" opacity=".54" stroke-dasharray="1 8"/>
      <circle r="245" stroke-width="1.5" opacity=".72"/>
      <ellipse rx="441" ry="202" transform="rotate(-38)" opacity=".72"/>
      <ellipse rx="452" ry="195" transform="rotate(-38)" opacity=".63"/>
      ${repeat(12, (i) => `<path transform="rotate(${30 * i})" d="M0 -260V-292M-9 -282H9" stroke-width="2"/>`)}
      ${repeat(4, (i) => stamp('flash', i % 2 ? 0 : i ? -282 : 282, i % 2 ? (i === 1 ? 282 : -282) : 0))}
    </g>
    <path d="M1510 398C1344 327 1410 205 1253 253Q1312 186 1395 219C1450 246 1445 324 1550 300ZM1792 325C1970 208 1924 433 2130 320Q2010 485 1914 377Q1872 324 1791 401Z" fill="url(#ribbon)" stroke="${lamp}" stroke-width="3"/>
    <path d="M1481 353C1399 306 1421 185 1274 241M1862 331C1951 310 1965 462 2110 337" fill="none" stroke="${lamp}" stroke-width="3"/>
    <path d="M1728 110C1838 -74 1973 201 2214 -62" fill="none" stroke="${brass}" stroke-width="13"/>
    <path d="M1728 110C1838 -74 1973 201 2214 -62" fill="none" stroke="${gilding}" stroke-width="10"/>
    <path d="M1728 107C1838 -77 1973 198 2214 -65" fill="none" stroke="${sun}" stroke-width="7" stroke-dasharray="5 11"/>
    <g transform="translate(1664 343) rotate(13)">
      <circle cy="-235" r="33" fill="none" stroke="${brass}" stroke-width="17"/>
      <circle cy="-238" r="33" fill="none" stroke="url(#gold)" stroke-width="12"/>
      <rect x="-32" y="-221" width="64" height="44" rx="10" fill="url(#gold)" stroke="${brass}" stroke-width="3"/>
      <path d="M-30 -215H30V-182H-30Z" fill="url(#gold)" stroke="${brass}" stroke-width="2"/>
      <path d="M-23 -199H24" stroke="${brass}" stroke-width="32" stroke-dasharray="2 6" opacity=".55"/>
      ${stamp('plume', 0, 0)}<g transform="scale(-1 1)">${stamp('plume', 0, 0)}</g>
      <circle cy="8" r="199" fill="${brass}" stroke="${ink}" stroke-width="4"/>
      <circle r="198" fill="url(#gold)" stroke="${sun}" stroke-width="3"/>
      <circle r="187" fill="none" stroke="${brass}" stroke-width="5" stroke-dasharray=".7 6"/>
      <circle r="178" fill="url(#dial)" stroke="${brass}" stroke-width="4"/>
      <circle r="174" fill="none" stroke="${lamp}" stroke-width="2"/>
      <circle r="166" fill="none" stroke="${gilding}" stroke-width="7" stroke-dasharray="2 6.69"/>
      ${repeat(12, (i) => stamp('hour', 0, 0, 1, i * 30))}
      <circle r="132" fill="none" stroke="${gilding}" stroke-width="2"/>
      ${repeat(4, (i) => stamp('arabesque', 0, 0, 1, 45 + i * 90))}
      <g transform="scale(4.72) translate(-32 -32)" stroke-linejoin="round">
        <use href="#frame" fill="url(#gold)" stroke="${brass}" stroke-width="1.2"/>
        <g transform="translate(32 32) scale(.88) translate(-32 -32)">
          <use href="#frame" fill="url(#gem)" stroke="${sun}" stroke-width=".86"/>
          <g clip-path="url(#cut)">
            <path d="M32 32L0 8L38 0ZM32 32L64 22L59 42ZM32 32L5 48L17 60Z" fill="${glint}" opacity=".42"/>
            <path d="M32 32L2 36L0 21ZM32 32L23 64L43 64ZM32 32L54 0L39 0Z" fill="${depth}" opacity=".46"/>
          </g>
        </g>
        <circle r="20" cx="32" cy="32" fill="url(#gem)" stroke="url(#gold)" stroke-width="1.3"/>
        <path d="${glyph}" fill="${brass}" fill-rule="evenodd" stroke="${depth}" stroke-width="1.5" transform="translate(0 1)"/>
        <path d="${glyph}" fill="${sun}" fill-rule="evenodd" stroke="${lamp}" stroke-width=".9" stroke-linecap="round"/>
        <path d="M15 27Q19 12 38 14L28 18L23 22Z" fill="white" opacity=".52"/>
      </g>
      <path fill="url(#gold)" stroke="${brass}" stroke-width="2" d="M-25 190Q-7 201 0 192Q7 201 25 190L0 227Z"/>
      <path d="M0 211L19 245L0 270L-19 245Z" fill="url(#gem)" stroke="${lamp}" stroke-width="4"/>
      <path d="M0 217V261L-14 244Z" fill="${glint}" opacity=".7"/>
      ${stamp('flash', -102, -154, 1.57)}${stamp('flash', 96, 84, 1.33)}${stamp('flash', 128, 156, 1.9)}
    </g>`

  const garden = `
    <path d="M1922 -12Q2030 85 2210 76M2052 -10Q2105 28 2165 174" stroke="${pine}" stroke-width="16" fill="none"/>
    <g fill="${pine}">
      ${repeat(8, (i) => stamp('spray', 1828 + i * 52, -22 + pick(27), 0.73 + pick(8) / 10, 144 + pick(118)))}
      ${repeat(10, (i) => stamp('spray', 1450 + i * 85, 744 - pick(28), 1 + pick(10) / 10, pick(67) - 48))}
      ${repeat(7, (i) => stamp('spray', 2127 + i * 9, 718 - i * 38, 1 + pick(11) / 10, -80 + pick(70)))}
    </g>
    <g fill="${forest}">
      ${repeat(15, (i) => stamp('spray', 610 + i * 53, 758 - pick(28) + (i > 7 ? 55 : 0), 0.7 + pick(9) / 10, pick(112) - 68))}
      ${repeat(10, (i) => stamp('spray', 1373 + i * 91, 765 - pick(38), 1 + pick(9) / 10, pick(90) - 70))}
    </g>
    ${[
      [807, 610, 0.67],
      [861, 671, 1],
      [937, 705, 0.58],
      [1447, 672, 0.76],
      [1722, 678, 1.42],
      [1778, 617, 0.55],
      [1874, 573, 0.94],
      [1935, 518, 1.57],
      [2007, 571, 0.66],
      [2091, 444, 1.07],
      [2083, 616, 1.98],
      [1959, 690, 0.8],
      [1996, 54, 0.62],
      [2075, 81, 0.96],
      [2148, 132, 0.72],
    ]
      .map(([x, y, s]) => stamp('blossom', x, y, s, pick(90)))
      .join('')}
    ${repeat(21, (i) => stamp('mote', 670 + pick(1450), i % 2 ? 20 + pick(239) : 469 + pick(236), 0.45 + pick(8) / 10, pick(360)))}
    ${[
      [763, 347],
      [968, 394],
      [1168, 567],
      [1304, 397],
      [1498, 475],
      [1820, 155],
      [1865, 506],
      [1991, 278],
      [2080, 552],
    ]
      .map(([x, y]) => stamp('flash', x, y, 0.42 + pick(7) / 10))
      .join('')}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2160" height="720" viewBox="0 0 2160 720">
    <defs>${paints}${details}${railway}${metalwork}</defs>
${sky}${valley}${express}${station}${watch}${garden}
    <path fill="url(#grain)" d="M0 0H2160V720H0Z"/>
    <path fill="url(#margin)" d="M0 0H2160V720H0Z"/>
  </svg>`
}
