export default function SectionHeading({ eyebrow, title, description, align = 'left' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {eyebrow && (
        <p className="ui-eyebrow mb-3">{eyebrow}</p>
      )}
      <h1 className="ui-page-heading">{title}</h1>
      {description && <p className="ui-muted-text mt-4">{description}</p>}
    </div>
  );
}
