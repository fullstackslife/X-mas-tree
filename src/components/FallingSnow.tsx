export function FallingSnow({ active }: { active: boolean }) {
  if (!active) return null

  const flakes = Array.from({ length: 36 }, (_, i) => {
    const left = (i * 17 + 7) % 100
    const delay = (i % 10) * 0.45
    const duration = 8 + (i % 6)
    const size = 3 + (i % 5)
    return { left, delay, duration, size, key: i }
  })

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.key}
          className="snowflake absolute rounded-full bg-white/80"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  )
}
