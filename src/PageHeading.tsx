import type { LucideIcon } from 'lucide-react'

type PageHeadingProps = {
  icon: LucideIcon
  title: string
  titleId?: string
  description?: string
}

export function PageHeading({ icon: Icon, title, titleId, description }: PageHeadingProps) {
  return (
    <div className="interface-heading">
      <span className="interface-heading-icon" aria-hidden="true"><Icon size={19} /></span>
      <div>
        <h1 id={titleId}>{title}</h1>
        {description && <p>{description}</p>}
      </div>
    </div>
  )
}
