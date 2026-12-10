export function LoadingView() {
  return (
    <div role="status" aria-label="Loading simulation data">
      <div className="skeleton" />
    </div>
  );
}

export function EmptyView() {
  return (
    <section className="panel state">
      <h2>No simulation data yet</h2>
      <p className="caption">
        Generate seeded traces and benchmarks with the native engine, then reload this page.
      </p>
      <code>./demo.sh</code>
    </section>
  );
}

export function ErrorView({ message }: { message: string }) {
  return (
    <section className="panel state error" role="alert">
      <h2>Could not load simulation data</h2>
      <p className="caption">{message}</p>
    </section>
  );
}
