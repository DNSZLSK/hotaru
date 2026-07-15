interface StarsProps {
  value: number
  size?: number
}

export function Stars({ value, size = 16 }: StarsProps) {
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${value} étoile${value > 1 ? 's' : ''} sur 3`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="star" data-filled={i < value ? 'true' : 'false'}>
          ★
        </span>
      ))}
    </span>
  )
}
