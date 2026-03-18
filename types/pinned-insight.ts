export type PinnedInsight = {
  id: string;
  section: string;
  title: string;
  detail: string;
  source?: string;
};

export type NewPinnedInsight = Omit<PinnedInsight, "id">;
