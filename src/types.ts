export type LoadState = 'loading' | 'ready' | 'error';

export type SimilarityMatch = {
  label: string;
  detail: string;
};

export type ComparisonResult = {
  isSimilar: boolean;
  matches: SimilarityMatch[];
};
