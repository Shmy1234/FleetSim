export function LoadingView() {
  return (
    <div role="status" aria-label="Loading simulation data">
      <div className="skeleton" aria-hidden="true" />
      <p className="caption loading-caption">Loading recorded simulation data...</p>
    </div>
  );
}

export function EmptyView({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="panel state">
      <h2>No simulation data yet</h2>
      <p className="caption">
        Generate seeded traces and benchmarks with the native engine, then reload this page.
      </p>
      <code>node tools/demo.mjs</code>
      <button type="button" className="button" onClick={onRetry}>
        Check again
      </button>
    </section>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="panel state error" role="alert">
      <h2>Could not load simulation data</h2>
      <p className="caption">{message}</p>
      <button type="button" className="button" onClick={onRetry}>
        Retry
      </button>
    </section>
  );
}
