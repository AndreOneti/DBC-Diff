import type { DbcFile, DbcMessage, DbcSignal } from './types';

function stripComments(text: string): string {
  // Remove // style comments (some tools emit them); DBC uses // as line comment
  return text
    .split('\n')
    .map(line => {
      const idx = line.indexOf('//');
      return idx >= 0 ? line.slice(0, idx) : line;
    })
    .join('\n');
}

/** Split a line respecting double-quoted strings. */
function splitTokens(line: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && /\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function parseSignal(line: string): DbcSignal | null {
  // SG_ name [M|mX|mM] : start|len@order signed (factor,offset) [min|max] "unit" receivers
  const m = line.match(
    /^SG_\s+(\w+)\s*(M|m\d+m?M?|m\d+)?\s*:\s*(\d+)\|(\d+)@([01])([+-])\s*\(([^,]+),([^)]+)\)\s*\[([^\]|]*)\|([^\]]*)\]\s*"([^"]*)"\s*(.*)$/,
  );
  if (!m) return null;
  const [
    ,
    name,
    mux,
    startBit,
    length,
    order,
    sign,
    factor,
    offset,
    min,
    max,
    unit,
    receivers,
  ] = m;
  const isExtendedMux = !!mux && mux.startsWith('m');
  return {
    name,
    isMultiplexed: !!mux,
    multiplexerSwitch:
      mux === 'M'
        ? undefined
        : isExtendedMux
          ? mux.replace(/M$/, '')
          : undefined,
    isExtended: isExtendedMux,
    startBit: parseInt(startBit, 10),
    length: parseInt(length, 10),
    byteOrder: order === '0' ? 'motorola' : 'intel',
    isSigned: sign === '-',
    factor: parseFloat(factor),
    offset: parseFloat(offset),
    min: min !== '' ? parseFloat(min) : undefined,
    max: max !== '' ? parseFloat(max) : undefined,
    unit: unit || undefined,
    receivers: receivers.trim() ? receivers.trim().split(/\s*,\s*|\s+/) : [],
    attributes: {},
  };
}

function parseValTable(rest: string): [string, Map<number, string>] {
  const nameMatch = rest.match(/^(\w+)/);
  const name = nameMatch ? nameMatch[1] : 'unknown';
  const values = new Map<number, string>();
  const itemRe = /(\d+)\s*"((?:[^"\\]|\\.)*)"/g;
  let item: RegExpExecArray | null;
  while ((item = itemRe.exec(rest)) !== null) {
    values.set(parseInt(item[1], 10), item[2]);
  }
  return [name, values];
}

export function parseDbc(content: string): DbcFile {
  const text = stripComments(content);
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  const file: DbcFile = {
    nodes: [],
    messages: [],
    messageComments: new Map(),
    nodeComments: new Map(),
    valueTables: new Map(),
    signalValueTables: new Map(),
    attributes: {},
  };

  const messageByKey = new Map<string, DbcMessage>();
  const signalKey = new Map<string, DbcSignal>();

  const msgKey = (id: number, ext: boolean) => `${ext ? 'x' : 's'}${id}`;

  for (const line of lines) {
    if (line.startsWith('VERSION ')) {
      file.version = line.slice('VERSION '.length).trim().replace(/^"|"$/g, '');
      continue;
    }
    if (line.startsWith('BU_:')) {
      file.nodes = splitTokens(line.slice(4));
      continue;
    }
    if (line.startsWith('BO_ ')) {
      const m = line.match(/^BO_\s+(\d+)\s+(\w+)\s*:\s*(\d+)\s+(\S+)/);
      if (!m) continue;
      const id = parseInt(m[1], 10);
      const isExtended = id > 0x7ff;
      const msg: DbcMessage = {
        id,
        isExtended,
        name: m[2],
        dlc: parseInt(m[3], 10),
        transmitter: m[4],
        signals: [],
        attributes: {},
      };
      file.messages.push(msg);
      messageByKey.set(msgKey(id, isExtended), msg);
      continue;
    }
    if (line.startsWith('SG_ ')) {
      // Last BO_ wins; DBC requires SG_ after its BO_
      const last = file.messages[file.messages.length - 1];
      if (!last) continue;
      const sig = parseSignal(line);
      if (sig) {
        last.signals.push(sig);
        signalKey.set(`${msgKey(last.id, last.isExtended)}::${sig.name}`, sig);
      }
      continue;
    }
    if (line.startsWith('CM_ SG_ ')) {
      const m = line.match(/^CM_\s+SG_\s+(\d+)\s+(\w+)\s+"((?:[^"\\]|\\.)*)"/s);
      if (m) {
        const id = parseInt(m[1], 10);
        const sig = signalKey.get(`${msgKey(id, id > 0x7ff)}::${m[2]}`);
        if (sig) sig.comment = m[3];
      }
      continue;
    }
    if (line.startsWith('CM_ BO_ ')) {
      const m = line.match(/^CM_\s+BO_\s+(\d+)\s+"((?:[^"\\]|\\.)*)"/s);
      if (m) {
        const id = parseInt(m[1], 10);
        file.messageComments.set(id, m[2]);
        const msg = messageByKey.get(msgKey(id, id > 0x7ff));
        if (msg) msg.comment = m[2];
      }
      continue;
    }
    if (line.startsWith('CM_ BU_ ')) {
      const m = line.match(/^CM_\s+BU_\s+(\w+)\s+"((?:[^"\\]|\\.)*)"/s);
      if (m) file.nodeComments.set(m[1], m[2]);
      continue;
    }
    if (line.startsWith('CM_ ')) {
      const m = line.match(/^CM_\s+"((?:[^"\\]|\\.)*)"/s);
      if (m && file.version === undefined) file.version = m[1];
      continue;
    }
    if (line.startsWith('BA_DEF_ ')) {
      const m = line.match(/^BA_DEF_\s+\S+\s+"(\w+)"\s+(\w+)/);
      if (m) file.attributes[m[1]] = m[2];
      continue;
    }
    if (line.startsWith('BA_ ')) {
      const m = line.match(
        /^BA_\s+"(\w+)"\s+(?:(BO_|SG_)\s+(\d+)(?:\s+(\w+))?\s+)?(-?\d+(?:\.\d+)?|"[^"]*")/,
      );
      if (!m) continue;
      const [, attr, objType, objId, objSignal, value] = m;
      const parsed: string | number = value.startsWith('"')
        ? value.slice(1, -1)
        : Number(value.includes('.') ? parseFloat(value) : parseInt(value, 10));
      if (!objType) {
        file.attributes[attr] = parsed;
        continue;
      }
      const id = parseInt(objId, 10);
      if (objType === 'BO_') {
        const msg = messageByKey.get(msgKey(id, id > 0x7ff));
        if (msg) {
          msg.attributes[attr] = parsed;
          if (attr === 'GenMsgCycleTime') msg.cycleTime = Number(parsed);
        }
      } else if (objType === 'SG_') {
        const sigName = objSignal || '';
        const sig = signalKey.get(`${msgKey(id, id > 0x7ff)}::${sigName}`);
        if (sig) sig.attributes[attr] = parsed;
      }
      continue;
    }
    if (line.startsWith('VAL_ ')) {
      const rest = line.slice(5);
      const m = rest.match(/^(\d+)\s+(\w+)\s+(.*)$/s);
      if (m) {
        const id = parseInt(m[1], 10);
        const sigName = m[2];
        const key = `${msgKey(id, id > 0x7ff)}::${sigName}`;
        const [, table] = parseValTable(`${sigName} ${m[3]}`);
        file.signalValueTables.set(key, table);
      } else {
        const [name, table] = parseValTable(rest);
        file.valueTables.set(name, table);
      }
      continue;
    }
  }

  return file;
}
