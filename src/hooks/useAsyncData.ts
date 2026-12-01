import { useEffect, useRef, useState } from "react";

export function useAsyncData<T>(
  loader: () => Promise<T>,
  dependencies: readonly unknown[] = [],
) {
  const loaderRef = useRef(loader);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  loaderRef.current = loader;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    void loaderRef.current()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        const message =
          reason instanceof Error ? reason.message : "Não foi possível carregar os dados.";
        if (active) {
          setData(null);
          setError(message);
        }
        console.error("Falha ao carregar dados:", message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [...dependencies, reloadKey]);

  return {
    data,
    loading,
    error,
    reload: () => setReloadKey((key) => key + 1),
  };
}
