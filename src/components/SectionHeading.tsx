type Props = { id: string; eyebrow: string; title: string; lead?: string }

export function SectionHeading({ id, eyebrow, title, lead }: Props) {
  return (
    <div data-reveal>
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="heading mt-3">
        {title}
      </h2>
      {lead && <p className="lead mt-5">{lead}</p>}
    </div>
  )
}
