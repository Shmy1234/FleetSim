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
}

function toFailure<T>(error: unknown): Loadable<T> {
  if (error instanceof MissingDataError) {
    return { status: "empty" };
  }
  const message = error instanceof DataError || error instanceof Error ? error.message : "unknown";
  return { status: "error", message };
}

export function useLibrary(fetcher: Fetcher): Loadable<Library> {
  const [state, setState] = useState<Loadable<Library>>({ status: "loading" });
  useEffect(() => {
    let active = true;
    const load = async () => {
      const manifest = parseManifest(await fetchJson(fetcher, "data/manifest.json"));
      const bench =
        manifest.bench === null
          ? null
          : parseBench(await fetchJson(fetcher, `data/${manifest.bench}`));
      return { manifest, bench };
    };
    load().then(
      (value) =>
        active &&
        setState(
          value.manifest.traces.length === 0 ? { status: "empty" } : { status: "ready", value },
        ),
      (error) => active && setState(toFailure(error)),
    );
    return () => {
      active = false;
    };
  }, [fetcher]);
  return state;
}

export function useTrace(fetcher: Fetcher, file: string | null): Loadable<Trace> {
  const [state, setState] = useState<Loadable<Trace>>({ status: "loading" });
  useEffect(() => {
    if (file === null) {
      return;
    }
    let active = true;
    setState({ status: "loading" });
    fetchJson(fetcher, `data/${file}`)
      .then(parseTrace)
      .then(
        (value) => active && setState({ status: "ready", value }),
        (error) => active && setState(toFailure(error)),
      );
    return () => {
      active = false;
    };
  }, [fetcher, file]);
  return state;
}
