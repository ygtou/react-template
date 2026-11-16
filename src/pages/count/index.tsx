export function CountPage() {
  const count = useCountStore(s => s.count)
  const increment = useCountStore(s => s.increment)

  return (
    <button
      type="button"
      onClick={increment}
    >
      Add 1 to
      {' '}
      {count}
      ?
    </button>
  )
}
