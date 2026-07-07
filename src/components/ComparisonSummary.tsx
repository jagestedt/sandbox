import type { ComparisonResult } from '../types';

type ComparisonSummaryProps = {
  comparison: ComparisonResult | null;
  selectedCount: number;
  selectionCount: number;
  onReset: () => void;
};

export default function ComparisonSummary({
  comparison,
  selectedCount,
  selectionCount,
  onReset,
}: ComparisonSummaryProps) {
  return (
    <div className="comparison-summary" aria-live="polite">
      <p className="comparison-summary__eyebrow">Similarity verdict</p>
      <h2 id="comparison-title" className="comparison-summary__title">
        {comparison
          ? comparison.isSimilar
            ? 'Yes, these movies are similar.'
            : 'Not yet similar.'
          : selectedCount === 1
            ? 'Choose one more movie.'
            : 'Select any two movies below.'}
      </h2>

      <p
        className={`comparison-summary__pill${
          comparison
            ? comparison.isSimilar
              ? ' comparison-summary__pill--match'
              : ' comparison-summary__pill--miss'
            : ''
        }`}
      >
        {comparison
          ? `${comparison.matches.length} / 5 shared properties`
          : `${selectedCount} / 2 movies selected`}
      </p>

      <p className="comparison-summary__copy">
        {comparison
          ? comparison.isSimilar
            ? 'The pair meets the current threshold of three shared properties.'
            : 'They need at least three matching properties to count as similar.'
          : 'You can click a selected card again to swap it out without using reset.'}
      </p>

      <button
        className="comparison-summary__reset"
        disabled={selectionCount === 0}
        onClick={onReset}
        type="button"
      >
        Reset selection
      </button>

      <section
        className="similarities-panel"
        aria-labelledby="similarities-title"
      >
        <h3 id="similarities-title">Matching properties</h3>

        {comparison ? (
          comparison.matches.length > 0 ? (
            <ul className="similarities-panel__list">
              {comparison.matches.map((match) => (
                <li className="similarities-panel__item" key={match.label}>
                  <strong>{match.label}:</strong> {match.detail}
                </li>
              ))}
            </ul>
          ) : (
            <p className="similarities-panel__empty">
              No shared properties yet across the five comparison rules.
            </p>
          )
        ) : (
          <p className="similarities-panel__empty">
            The comparison highlights exactly which rules match instead of only
            returning a yes or no verdict.
          </p>
        )}
      </section>
    </div>
  );
}
