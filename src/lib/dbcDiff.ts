import type {
  DbcFile,
  DbcDiff,
  DbcMessage,
  DbcSignal,
  FieldChange,
  MessageDiff,
  SignalDiff,
  DiffKind,
  DiffSummary,
  ValueTableDiff,
  AttributeDiff,
} from './types';

function fmt(v: unknown): string {
  if (v === undefined || v === null) return '—';
  return String(v);
}

function diffRecord(
  a: Record<string, string | number>,
  b: Record<string, string | number>,
): FieldChange[] {
  const changes: FieldChange[] = [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const av = a[key];
    const bv = b[key];
    if (fmt(av) !== fmt(bv)) {
      changes.push({ field: key, old: fmt(av), new: fmt(bv) });
    }
  }
  return changes;
}

function signalToRecord(s: DbcSignal): Record<string, string | number> {
  return {
    startBit: s.startBit,
    length: s.length,
    byteOrder: s.byteOrder,
    signed: s.isSigned ? 'yes' : 'no',
    factor: s.factor,
    offset: s.offset,
    min: s.min ?? '',
    max: s.max ?? '',
    unit: s.unit ?? '',
    multiplexerSwitch: s.multiplexerSwitch ?? (s.isMultiplexed ? 'M' : ''),
    comment: s.comment ?? '',
    ...s.attributes,
  };
}

function messageToRecord(m: DbcMessage): Record<string, string | number> {
  return {
    name: m.name,
    dlc: m.dlc,
    transmitter: m.transmitter,
    cycleTime: m.cycleTime ?? '',
    comment: m.comment ?? '',
    ...m.attributes,
  };
}

function diffMessage(a: DbcMessage, b: DbcMessage): MessageDiff {
  const changes = diffRecord(messageToRecord(a), messageToRecord(b));
  const signals: SignalDiff[] = [];

  const aNames = new Map(a.signals.map((s) => [s.name, s]));
  const bNames = new Map(b.signals.map((s) => [s.name, s]));

  for (const s of b.signals) {
    const old = aNames.get(s.name);
    if (!old) {
      signals.push({ name: s.name, kind: 'added', changes: [] });
      continue;
    }
    const sigChanges = diffRecord(signalToRecord(old), signalToRecord(s));
    const oldValues = a.comment ? undefined : undefined;
    void oldValues;
    signals.push({ name: s.name, kind: sigChanges.length ? 'changed' : 'unchanged', changes: sigChanges });
  }
  for (const s of a.signals) {
    if (!bNames.has(s.name)) {
      signals.push({ name: s.name, kind: 'removed', changes: [] });
    }
  }

  const order: Record<DiffKind, number> = { added: 0, removed: 1, changed: 2, unchanged: 3 };
  signals.sort((x, y) => order[x.kind] - order[y.kind] || x.name.localeCompare(y.name));

  return {
    id: b.id,
    name: b.name,
    kind: changes.length || signals.some((s) => s.kind !== 'unchanged') ? 'changed' : 'unchanged',
    changes,
    signals,
  };
}

function diffValueTable(
  a: Map<number, string> | undefined,
  b: Map<number, string> | undefined,
): FieldChange[] {
  const changes: FieldChange[] = [];
  const keys = new Set([...(a?.keys() ?? []), ...(b?.keys() ?? [])]);
  const sorted = [...keys].sort((x, y) => x - y);
  for (const key of sorted) {
    const av = a?.get(key);
    const bv = b?.get(key);
    if (fmt(av) !== fmt(bv)) {
      changes.push({ field: String(key), old: fmt(av), new: fmt(bv) });
    }
  }
  return changes;
}

export function diffDbc(a: DbcFile, b: DbcFile): DbcDiff {
  const messages: MessageDiff[] = [];

  const aById = new Map(a.messages.map((m) => [m.id, m]));
  const bById = new Map(b.messages.map((m) => [m.id, m]));

  const summary: DiffSummary = {
    messagesAdded: 0,
    messagesRemoved: 0,
    messagesChanged: 0,
    signalsAdded: 0,
    signalsRemoved: 0,
    signalsChanged: 0,
    attributesChanged: 0,
    valueTablesChanged: 0,
    nodesChanged: 0,
  };

  const order: Record<DiffKind, number> = { added: 0, removed: 1, changed: 2, unchanged: 3 };

  for (const msg of b.messages) {
    const old = aById.get(msg.id);
    if (!old) {
      messages.push({
        id: msg.id,
        name: msg.name,
        kind: 'added',
        changes: [],
        signals: msg.signals.map((s) => ({ name: s.name, kind: 'added' as const, changes: [] })),
      });
      continue;
    }
    messages.push(diffMessage(old, msg));
  }
  for (const msg of a.messages) {
    if (!bById.has(msg.id)) {
      messages.push({
        id: msg.id,
        name: msg.name,
        kind: 'removed',
        changes: [],
        signals: msg.signals.map((s) => ({ name: s.name, kind: 'removed' as const, changes: [] })),
      });
    }
  }

  messages.sort(
    (x, y) => order[x.kind] - order[y.kind] || x.id - y.id,
  );

  for (const m of messages) {
    if (m.kind === 'added') summary.messagesAdded++;
    else if (m.kind === 'removed') summary.messagesRemoved++;
    else if (m.kind === 'changed') summary.messagesChanged++;
    for (const s of m.signals) {
      if (s.kind === 'added') summary.signalsAdded++;
      else if (s.kind === 'removed') summary.signalsRemoved++;
      else if (s.kind === 'changed') summary.signalsChanged++;
    }
  }

  const valueTables: ValueTableDiff[] = [];
  const vtNames = new Set([...a.valueTables.keys(), ...b.valueTables.keys()]);
  for (const name of vtNames) {
    const changes = diffValueTable(a.valueTables.get(name), b.valueTables.get(name));
    if (changes.length) {
      valueTables.push({
        name,
        kind: !a.valueTables.has(name) ? 'added' : !b.valueTables.has(name) ? 'removed' : 'changed',
        changes,
      });
    }
  }

  const signalVtNames = new Set([...a.signalValueTables.keys(), ...b.signalValueTables.keys()]);
  for (const name of signalVtNames) {
    const changes = diffValueTable(a.signalValueTables.get(name), b.signalValueTables.get(name));
    if (changes.length) {
      valueTables.push({
        name,
        kind: !a.signalValueTables.has(name)
          ? 'added'
          : !b.signalValueTables.has(name)
            ? 'removed'
            : 'changed',
        changes,
      });
    }
  }
  valueTables.sort((x, y) => order[x.kind] - order[y.kind] || x.name.localeCompare(y.name));
  summary.valueTablesChanged = valueTables.length;

  const nodes: NodeDiffLite[] = [];
  const nodeSet = new Set([...a.nodes, ...b.nodes]);
  for (const n of nodeSet) {
    const inA = a.nodes.includes(n);
    const inB = b.nodes.includes(n);
    if (inA && inB) continue;
    nodes.push({ name: n, kind: inB ? 'added' : 'removed' });
  }
  nodes.sort((x, y) => x.name.localeCompare(y.name));
  summary.nodesChanged = nodes.length;

  const attributes: AttributeDiff[] = [];
  const attrKeys = new Set([...Object.keys(a.attributes), ...Object.keys(b.attributes)]);
  for (const key of attrKeys) {
    const av = a.attributes[key];
    const bv = b.attributes[key];
    if (fmt(av) !== fmt(bv)) {
      attributes.push({
        name: key,
        kind: key in a.attributes && key in b.attributes ? 'changed' : key in b.attributes ? 'added' : 'removed',
        changes: [{ field: 'value', old: fmt(av), new: fmt(bv) }],
      });
    }
  }
  attributes.sort((x, y) => order[x.kind] - order[y.kind] || x.name.localeCompare(y.name));
  summary.attributesChanged = attributes.length;

  return { messages, valueTables, nodes, attributes, summary };
}

type NodeDiffLite = { name: string; kind: 'added' | 'removed' };
