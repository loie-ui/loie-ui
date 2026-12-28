import { createElement, Fragment, memo, useMemo, type ReactNode } from 'react'
import MarkdownIt, { type Env, type Token } from 'markdown-it'
import remend from 'remend'
import { CopyButton, useI18n } from '@loie-ui/react'

/** Metadata supplied by the host application. Never inferred from generated text. */
export interface CitationSource {
  title: string
  href?: string
  excerpt?: string
}
export interface InlineCitation extends CitationSource {
  id: string
}
export interface MarkdownProps {
  /** Raw Markdown, never pre-rendered HTML. */
  content: string
  className?: string
  /** Keep soft line breaks. Defaults to true for chat. */
  breaks?: boolean
  /** Show external links as plain text. Defaults to false. */
  disableLinks?: boolean
  /** Host source IDs referenced by [[cite:id]] in an ordinary text run. */
  sources?: Readonly<Record<string, CitationSource>>
  /** Render a trusted inline element. Receives only a validated external URL. */
  renderCitation?: (citation: InlineCitation) => ReactNode
}

const parser = new MarkdownIt({ html: false, linkify: false, typographer: false, maxNesting: 32 })
// The inline parser preserves escapes, inline code and code fences. Only a
// complete literal marker becomes a token. Link labels cannot contain a link.
parser.inline.ruler.before('link', 'au_citation', (state, silent) => {
  // Leave silent bracket scans to the built-in Markdown link parser.
  if (silent || state.linkLevel || !state.src.startsWith('[[cite:', state.pos)) return false
  const candidate = state.src.slice(state.pos, Math.min(state.posMax, state.pos + 265))
  const match = /^\[\[cite:([\p{L}\p{M}\p{N}_.:-]{1,128})\]\]/u.exec(candidate)
  if (!match) return false
  state.push('au_citation', '', 0).content = match[0]
  state.pos += match[0].length
  return true
})

// remend normally treats an unfinished bracket pair as a partial hyperlink.
// Keep a marker literal until the final bracket arrives.
function inCitationTail(content: string) {
  if (content.endsWith('[')) return true
  const start = content.lastIndexOf('[[')
  if (start < 0 || content.length - start > 265) return false
  const tail = content.slice(start)
  return '[[cite:'.startsWith(tail) || /^\[\[cite:[\p{L}\p{M}\p{N}_.:-]{0,128}\]?$/u.test(tail)
}

const allowed = new Set([
  'strong',
  'em',
  's',
  'blockquote',
  'p',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
])

function link(href: string | null) {
  if (!href || !/^https?:\/\//i.test(href)) return undefined
  try {
    const url = new URL(href)
    if (!url.username && !url.password && ['https:', 'http:'].includes(url.protocol)) return url.href
  } catch {
    // An incomplete or invalid link stays readable, never actionable.
  }
  return undefined
}

function Code({ source, language, pending }: { source: string; language: string; pending: boolean }) {
  const { t } = useI18n()
  return (
    <figure className="au-md-code">
      <figcaption>
        <span>{language || t('代码', 'Code')}</span>
        <CopyButton text={source} disabled={pending} />
      </figcaption>
      <pre tabIndex={0}>
        <code>{source}</code>
      </pre>
    </figure>
  )
}

type RenderConfig = Pick<MarkdownProps, 'sources' | 'renderCitation'> & {
  breaks: boolean
  disableLinks: boolean
  pending: boolean
}

function citation(marker: string, config: RenderConfig): ReactNode {
  const id = marker.slice(7, -2)
  const { sources, renderCitation, disableLinks } = config
  if (!sources || !Object.hasOwn(sources, id)) return marker
  const entry = sources[id]
  if (!entry || typeof entry.title !== 'string' || !entry.title.trim()) return marker
  const href = !disableLinks && typeof entry.href === 'string' ? link(entry.href) : undefined
  const excerpt = typeof entry.excerpt === 'string' ? entry.excerpt : undefined
  const { title } = entry
  if (renderCitation) return renderCitation({ id, title, href, excerpt })
  const label = (
    <span className="au-md-cite" data-cite-id={id} title={excerpt}>
      {title}
    </span>
  )
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer">
      {label}
    </a>
  ) : (
    label
  )
}

function renderTokens(tokens: Token[], config: RenderConfig): ReactNode[] {
  let index = 0
  function consume(): ReactNode[] {
    const children: ReactNode[] = []
    while (index < tokens.length) {
      const key = index
      const token = tokens[index++]
      if (token.nesting === -1) break
      if (token.nesting === 1) {
        const body = consume()
        if (token.hidden) {
          children.push(<Fragment key={key}>{body}</Fragment>)
          continue
        }
        if (token.type === 'link_open') {
          const href = !config.disableLinks && link(String(token.attrGet('href') ?? ''))
          children.push(
            href ? (
              <a
                href={href}
                key={key}
                target="_blank"
                rel="noopener noreferrer nofollow"
                referrerPolicy="no-referrer"
              >
                {body}
              </a>
            ) : (
              <Fragment key={key}>{body}</Fragment>
            ),
          )
        } else if (token.tag === 'table') {
          children.push(
            <div key={key} className="au-md-scroll" tabIndex={0}>
              <table>{body}</table>
            </div>,
          )
        } else if (allowed.has(token.tag)) {
          const align = String(token.attrGet('style') ?? '').match(
            /^text-align:(center|left|right)$/,
          )?.[1]
          const start = token.attrGet('start')
          children.push(
            createElement(
              token.tag,
              {
                key,
                ...(token.tag === 'ol' && start ? { start: Number(start) } : {}),
                ...(align ? { style: { textAlign: align } } : {}),
              },
              body,
            ),
          )
        }
        continue
      }
      switch (token.type) {
        case 'inline':
          children.push(<Fragment key={key}>{renderTokens(token.children ?? [], config)}</Fragment>)
          break
        case 'au_citation':
          children.push(<Fragment key={key}>{citation(token.content, config)}</Fragment>)
          break
        case 'code_inline':
          children.push(<code key={key}>{token.content}</code>)
          break
        case 'hardbreak':
          children.push(<br key={key} />)
          break
        case 'softbreak':
          children.push(config.breaks ? <br key={key} /> : '\n')
          break
        case 'hr':
          children.push(<hr key={key} />)
          break
        case 'image':
          children.push(
            <span key={key} className="au-md-alt">
              {token.content}
            </span>,
          )
          break
        case 'code_block':
        case 'fence': {
          const language = token.info.trim().split(/\s/)[0]?.slice(0, 32) ?? ''
          children.push(
            <Code key={key} language={language} source={token.content} pending={config.pending} />,
          )
          break
        }
        default:
          children.push(token.content)
      }
    }
    return children
  }
  return consume()
}

// Markdown-it finds top-level block boundaries, preserving multiline fences,
// quote and list nesting. Memoized siblings avoid reparsing stable inline content.
function splitBlocks(raw: string) {
  const source = raw.replace(/\r\n?/g, '\n')
  if (!/[\n\t]| {4}|`{3}|~{3}/.test(source)) return { parts: [source], tailHasCode: false }
  const tokens: Token[] = []
  const env: Env = {}
  parser.block.parse(source, parser, env, tokens)
  const lines = source.split('\n')
  const parts: string[] = []
  let start = 0
  let tailHasCode = false
  for (const token of tokens) {
    const at = token.map?.[0]
    // References in lists or quotes also resolve across the entire document.
    if (
      !env.references &&
      token.level === 0 &&
      token.nesting >= 0 &&
      at &&
      at > start &&
      !lines[at - 1].trim()
    ) {
      parts.push(lines.slice(start, at).join('\n') + '\n')
      start = at
      tailHasCode = false
    }
    if (token.type === 'code_block' || token.type === 'fence') tailHasCode = true
  }
  parts.push(lines.slice(start).join('\n'))
  return { parts, tailHasCode }
}
const Block = memo(function Block({
  content,
  pending,
  preserveCode,
  breaks,
  disableLinks,
  sources,
  renderCitation,
}: RenderConfig & { content: string; preserveCode: boolean }) {
  // Repair an unfinished final run only. Never persist the repair or change code.
  const source =
    pending && !preserveCode && content.length <= 32768 && !inCitationTail(content)
      ? remend(content, {
          linkMode: 'text-only',
          htmlTags: false,
          pendingInlineMarkers: true,
          katex: false,
        })
      : content
  const tokens = parser.parse(source, {})
  // CJK emphasis can start directly after a word. Until the next character
  // arrives, an unpaired delimiter is still a plain text token. Leave parsed
  // closing delimiters, escapes and literal code alone.
  const tail = pending && !preserveCode && /\p{L}(\*{1,2})$/u.exec(source)
  if (tail && !source.includes('`')) {
    for (let i = tokens.length - 1; i >= 0; i--) {
      const inline = tokens[i]
      if (inline.nesting === -1) continue
      const last = inline.type === 'inline' ? inline.children?.at(-1) : null
      if (last?.type === 'text' && last.content.endsWith(tail[1]))
        last.content = last.content.slice(0, -tail[1].length)
      break
    }
  }
  return <>{renderTokens(tokens, { pending, breaks, disableLinks, sources, renderCitation })}</>
})
export function Body({
  content,
  className = '',
  breaks = true,
  disableLinks = false,
  sources,
  renderCitation,
  pending = false,
  incomplete = false,
}: MarkdownProps & { pending?: boolean; incomplete?: boolean }) {
  const { parts, tailHasCode } = useMemo(() => splitBlocks(content), [content])
  return (
    <div className={('au-md ' + className).trim()} aria-busy={pending || undefined}>
      {parts.map((part, i) => (
        <Block
          key={i}
          content={part}
          pending={(pending || incomplete) && i === parts.length - 1}
          preserveCode={tailHasCode && i === parts.length - 1}
          breaks={breaks}
          disableLinks={disableLinks}
          sources={sources}
          renderCitation={renderCitation}
        />
      ))}
    </div>
  )
}
export function Markdown(props: MarkdownProps) {
  return <Body {...props} />
}
