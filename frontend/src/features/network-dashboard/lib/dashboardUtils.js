let idCounter = 1000;

export function nextId() {
  idCounter += 1;
  return `id-${idCounter}`;
}

export function groupUartOutput(entries) {
  return entries.reduce((groups, entry) => {
    const previous = groups[groups.length - 1];

    // Serial reads can split a line or a CR+LF pair. Joining adjacent receive
    // events prevents transport chunk boundaries from appearing in the UI.
    if (entry.direction === 'in' && previous?.direction === 'in') {
      previous.data += entry.data;
      return groups;
    }

    groups.push({ ...entry });
    return groups;
  }, []);
}

export function isValidIpv4(value) {
  const trimmed = value.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 4 || !parts.every(part => (
    /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255
  ))) return false;

  const octets = parts.map(Number);
  return octets[0] > 0
    && (octets[0] !== 127 || trimmed === '127.0.0.1')
    && octets[0] < 224
    && trimmed !== '255.255.255.255';
}

export function validateBoardDetails(details) {
  if (!details.name.trim()) return 'Enter a board name';
  if (!isValidIpv4(details.ip)) return 'Enter a usable board IPv4 address';

  const port = Number(details.port || '5005');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return 'UDP/TCP port must be between 1 and 65535';
  }
  return '';
}

export function parseBoardMarkdown(text) {
  const frontmatterMatch = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!frontmatterMatch) return { name: '', summary: '' };

  const frontmatter = frontmatterMatch[1];
  const body = frontmatterMatch[2] || '';
  const getField = (key) => {
    const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
    return match ? match[1].trim().replace(/^["']|["']$/g, '') : '';
  };

  const name = getField('name') || getField('mpn');
  const partMatch = getField('device').match(/part:\s*([^,}]+)/);
  const devicePart = partMatch ? partMatch[1].trim() : '';
  const bullets = [];
  const sectionPattern = /## .+\n([\s\S]*?)(?=\n##|\n*$)/g;
  const firstTwoSections = [...body.matchAll(sectionPattern)].slice(0, 2);

  for (const sectionMatch of firstTwoSections) {
    const firstBullet = sectionMatch[1]
      .split('\n')
      .find(line => line.trim().startsWith('-'));
    if (firstBullet) bullets.push(firstBullet.replace(/^-\s*/, '').trim());
  }

  const summary = [devicePart, ...bullets].filter(Boolean).join(' · ');
  return { name, summary };
}
