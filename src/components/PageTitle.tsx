import { Info as IconInfo } from 'lucide-react'

type Props = { title: string, subtitle: string, hideBadge?: boolean }

export function PageTitle({ title, subtitle, hideBadge }: Props) {
  const label = <><IconInfo size={18} aria-hidden />Simulated data  ·  2025</>
  return <div className="page-title">
    <div><h1 tabIndex={-1}>{title}</h1><p>{subtitle}</p></div>
    {hideBadge ? <span className="data-badge">{label}</span> :
      <a className="data-badge" href="#/about" title="About this dataset">{label}</a>}
  </div>
}
