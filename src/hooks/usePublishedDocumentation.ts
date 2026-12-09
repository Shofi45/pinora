import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { DocumentationItem } from "@/lib/types";

export function usePublishedDocumentation() {
  const [items, setItems] = useState<DocumentationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!supabase) {
        setError("Dokumentasi belum tersedia karena Supabase belum dikonfigurasi.");
        setLoading(false);
        return;
      }

      const { data, error: resultError } = await supabase
        .from("documentation_pages")
        .select("id,slug,title,summary,content,cover_image,sort_order,published")
        .eq("published", true)
        .order("sort_order")
        .order("created_at");

      if (!active) return;
      if (resultError) {
        setError(`Gagal memuat dokumentasi. ${resultError.message}`);
      } else {
        setItems((data ?? []) as DocumentationItem[]);
      }
      setLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  return { items, loading, error };
}
