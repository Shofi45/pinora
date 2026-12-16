import { useCallback, useEffect, useState } from "react";
import { FALLBACK_LESSONS } from "@/lib/lessons";
import { supabase } from "@/lib/supabase";
import type { Lesson } from "@/lib/types";

/**
 * Materi belajar dari tabel `lessons`. RLS memastikan pengunjung hanya menerima materi terbit,
 * sedangkan admin menerima semuanya. `fromDb` false berarti data bawaan (tabel belum ada / error).
 */
export function useLessons() {
  const [lessons, setLessons] = useState<Lesson[]>(
    supabase ? [] : FALLBACK_LESSONS,
  );
  const [loading, setLoading] = useState(Boolean(supabase));
  const [fromDb, setFromDb] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!supabase) {
      setError("Supabase belum dikonfigurasi.");
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("lessons")
      .select("*")
      .order("sort_order")
      .order("created_at");
    if (error || !data) {
      setLessons(FALLBACK_LESSONS);
      setFromDb(false);
      setError(error?.message ?? "Daftar materi tidak tersedia.");
    } else {
      setLessons(data as Lesson[]);
      setFromDb(true);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { lessons, loading, fromDb, error, reload };
}
