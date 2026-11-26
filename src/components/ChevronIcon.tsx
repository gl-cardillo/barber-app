const paths = {
  right: 'M7.5 4.5 13 10l-5.5 5.5',
  left: 'M12.5 4.5 7 10l5.5 5.5',
  up: 'M4.5 12.5 10 7l5.5 5.5',
  down: 'M4.5 7.5 10 13l5.5-5.5',
}

export function ChevronIcon({
  direction = 'right',
  className,
}: {
  direction?: keyof typeof paths
  className?: string
}) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className={className}>
      <path d={paths[direction]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
