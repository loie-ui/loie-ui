import { useState } from 'react'
import { Button, SearchInput, useTheme } from '@loie-ui/react'
import type { CatalogEntry } from './generated/catalog'

export function ApiReference({ item }: { item: CatalogEntry }) {
  const { t } = useTheme()
  const [term, search] = useState('')
  const all = item.props
  const query = term.trim().toLowerCase()
  const matches = query
    ? all.filter((prop) =>
        [prop.name, prop.type, prop.descZh, prop.descEn].some((s) => s?.toLowerCase().includes(query)),
      )
    : all
  const headings = [
    t('属性', 'Prop'),
    t('说明', 'Description'),
    t('类型', 'Type'),
    t('默认值', 'Default'),
  ]
  return (
    <section className="api-ref">
      <div className="api-tools">
        <h2>
          {t('属性', 'Props')}{' '}
          <small aria-live="polite">
            {query ? matches.length + ' / ' : ''}
            {all.length}
          </small>
        </h2>
        {all.length >= 8 && (
          <SearchInput
            className="api-search"
            size="small"
            placeholder={t('按名称、类型或用途查找', 'Filter by name, type or purpose')}
            aria-label={t('查找属性', 'Filter props')}
            value={term}
            onChange={(event) => search(event.target.value)}
          />
        )}
      </div>
      {!all.length ? (
        <p>{t('这个组件没有需要单独设置的属性。', 'This component has no component-specific props.')}</p>
      ) : (
        <div className="prop-scroll">
          <table className="props" aria-label={item.name + ' ' + t('属性', 'props')}>
            <thead>
              <tr>
                {headings.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matches.map((p) => (
                <tr key={p.name}>
                  <th scope="row">
                    <code>{p.name}</code>
                    {p.required && (
                      <sup aria-label={t('必填', 'Required')} title={t('必填', 'Required')}>
                        {' '}
                        *
                      </sup>
                    )}
                  </th>
                  <td>{t(p.descZh, p.descEn)}</td>
                  <td data-label={headings[2]}>
                    <code>{p.type}</code>
                  </td>
                  <td data-label={headings[3]}>
                    {p.defaultZh && p.defaultEn ? (
                      t(p.defaultZh, p.defaultEn)
                    ) : p.default ? (
                      <code>{p.default}</code>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!matches.length && (
            <div className="api-no-match" role="status">
              {t('没有匹配的属性', 'No matching props')}
              <Button size="small" onClick={() => search('')}>
                {t('清空搜索', 'Clear search')}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
