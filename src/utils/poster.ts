import type { Block, Product } from '../api/data-type';

function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapTitle(
  title: string,
  maxLineLength: number,
  maxLines: number,
): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;

    if (nextLine.length <= maxLineLength) {
      currentLine = nextLine;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      lines.push(word.slice(0, maxLineLength));
      currentLine = word.slice(maxLineLength);
    }

    if (lines.length === maxLines) {
      return lines.map((line, index) =>
        index === maxLines - 1
          ? `${line.slice(0, Math.max(0, maxLineLength - 3))}...`
          : line,
      );
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }

  if (lines.length > maxLines) {
    return lines
      .slice(0, maxLines)
      .map((line, index) =>
        index === maxLines - 1
          ? `${line.slice(0, Math.max(0, maxLineLength - 3))}...`
          : line,
      );
  }

  return lines;
}

export function getImageTemplate(blocks: Block[]): string {
  return (
    blocks
      .flatMap((block) => block.templates)
      .find((template) => template.type === 'image')?.href ?? ''
  );
}

function buildRemoteImageUrl(template: string, movie: Product): string {
  const posterText = movie.path;
  const pathResolvedTemplate = template.replace(
    '{path}',
    encodeURIComponent(movie.path),
  );

  try {
    const url = new URL(pathResolvedTemplate);

    if (url.searchParams.get('text') === '{title}') {
      url.searchParams.set('text', posterText);
      return url.toString();
    }
  } catch {
    // Fall back to token replacement when the template is not a valid absolute URL.
  }

  return pathResolvedTemplate.replace(
    '{title}',
    encodeURIComponent(posterText),
  );
}

export function buildFallbackPosterUrl(movie: Product): string {
  const titleLines = wrapTitle(movie.title, 16, 4);
  const titleMarkup = titleLines
    .map(
      (line, index) =>
        `<tspan x="24" dy="${index === 0 ? 0 : 24}">${escapeSvgText(line)}</tspan>`,
    )
    .join('');
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" role="img" aria-label="${escapeSvgText(movie.title)} poster fallback">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f6dcc6" />
          <stop offset="100%" stop-color="#cb6d4b" />
        </linearGradient>
      </defs>
      <rect width="240" height="320" rx="24" fill="url(#bg)" />
      <rect x="18" y="18" width="204" height="284" rx="20" fill="rgba(255,250,242,0.22)" stroke="rgba(255,250,242,0.5)" />
      <circle cx="188" cy="56" r="26" fill="rgba(255,250,242,0.28)" />
      <circle cx="62" cy="258" r="38" fill="rgba(255,250,242,0.16)" />
      <text x="24" y="46" font-size="13" font-weight="700" letter-spacing="1.5" fill="#8d321d" font-family="Arial, sans-serif">MOVIE</text>
      <text x="24" y="150" font-size="25" font-weight="700" fill="#241a12" font-family="Arial, sans-serif">${titleMarkup}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getPosterUrl(template: string, movie: Product): string {
  if (!template) {
    return buildFallbackPosterUrl(movie);
  }
  return buildRemoteImageUrl(template, movie);
}
