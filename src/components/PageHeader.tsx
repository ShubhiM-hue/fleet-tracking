interface PageHeaderProps {
  title: string
  description?: string
  meta?: string
  action?: React.ReactNode
}

export function PageHeader({ title, description, meta, action }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between border-b border-border pb-4 mb-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        )}
        {meta && (
          <p className="text-xs text-muted-foreground font-mono mt-0.5">{meta}</p>
        )}
      </div>
      {action}
    </div>
  )
}
