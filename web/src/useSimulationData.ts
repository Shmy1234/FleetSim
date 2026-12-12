import { useEffect, useState } from "react";
import {
  DataError,
  MissingDataError,
  fetchJson,
  parseBench,
  parseManifest,
  parseTrace,
  type Bench,
  type Fetcher,
  type Manifest,
  type Trace,
} from "./data";

export type Loadable<T> =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; message: string }
  | { status: "ready"; value: T };

export interface Library {
  manifest: Manifest;
  bench: Bench | null;
  benchError: string | null;
  benchLoading: boolean;
}

function toFailure<T>(error: unknown): Loadable<T> {
  if (error instanceof MissingDataError) return { status: "empty" };
  const message = error instanceof DataError || error instanceof Error ? error.message : "unknown";
  return { status: "error", message };
}

async function loadLibrary(fetcher: Fetcher, publish: (state: Loadable<Library>) => void) {
  const manifest = parseManifest(await fetchJson(fetcher, "data/manifest.json"));
  if (manifest.traces.length === 0) {
    publish({ status: "empty" });
    return;
  }
  const value: Library = {
    manifest,
    bench: null,
    benchError: null,
    benchLoading: manifest.bench !== null,
  };
  publish({ status: "ready", value });
  if (manifest.bench === null) return;
  try {
    const bench = parseBench(await fetchJson(fetcher, `data/${manifest.bench}`));
    publish({ status: "ready", value: { ...value, bench, benchLoading: false } });
  } catch (error) {
    const benchError = error instanceof Error ? error.message : "Unknown benchmark error";
    publish({ status: "ready", value: { ...value, benchError, benchLoading: false } });
  }
}

export function useLibrary(fetcher: Fetcher, attempt = 0): Loadable<Library> {
  const [state, setState] = useState<Loadable<Library>>({ status: "loading" });
  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    loadLibrary(fetcher, (value) => {
      if (active) setState(value);
    }).catch((error) => active && setState(toFailure(error)));
    return () => {
      active = false;
    };
  }, [fetcher, attempt]);
  return state;
}

export function useTrace(fetcher: Fetcher, file: string | null, attempt = 0): Loadable<Trace> {
  const [response, setResponse] = useState<{
    file: string;
    attempt: number;
    value: Loadable<Trace>;
  } | null>(null);
  useEffect(() => {
    if (file === null) return;
    let active = true;
    const publish = (value: Loadable<Trace>) => {
      if (active) setResponse({ file, attempt, value });
    };
    fetchJson(fetcher, `data/${file}`)
      .then(parseTrace)
      .then(
        (value) => publish({ status: "ready", value }),
        (error) => publish(toFailure(error)),
      );
    return () => {
      active = false;
    };
  }, [fetcher, file, attempt]);
  return response?.file === file && response.attempt === attempt
    ? response.value
    : { status: "loading" };
}
