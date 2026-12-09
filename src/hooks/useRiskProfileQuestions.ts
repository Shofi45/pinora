import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { RiskProfileQuestion } from "@/lib/types";

export function useRiskProfileQuestions(includeDrafts = false) {
  const [questions, setQuestions] = useState<RiskProfileQuestion[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!supabase) {
      setQuestions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const query = supabase
      .from("risk_profile_questions")
      .select("*")
      .order("sort_order")
      .order("created_at");
    const { data, error: queryError } = includeDrafts
      ? await query
      : await query.eq("published", true);

    if (queryError) {
      setError(queryError.message);
      setQuestions([]);
    } else {
      setError(null);
      setQuestions((data ?? []) as RiskProfileQuestion[]);
    }
    setLoading(false);
  }, [includeDrafts]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { questions, loading, error, reload };
}
