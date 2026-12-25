export default function Status({ request, what }) {
  if (request.error) {
    return (
      <div className="notice" role="alert">
        <p>{request.error.message}</p>
        <button className="btn" onClick={request.reload}>Try again</button>
      </div>
    )
  }
  if (!request.loading) return null
  return (
    <p className="notice" role="status">
      {request.slow ? 'The server is starting up. This can take up to a minute.' : `Loading ${what}…`}
    </p>
  )
}
