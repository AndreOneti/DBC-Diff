export interface DbcSignal {
  name: string;
  multiplexerSwitch?: string;
  isMultiplexed: boolean;
  isExtended: boolean;
  startBit: number;
  length: number;
  byteOrder: 'intel' | 'motorola';
  isSigned: boolean;
  factor: number;
  offset: number;
  min?: number;
  max?: number;
  unit?: string;
  receivers: string[];
  comment?: string;
  attributes: Record<string, string | number>;
  valueTable?: string;
}

export interface DbcMessage {
  id: number;
  isExtended: boolean;
  name: string;
  dlc: number;
  transmitter: string;
  signals: DbcSignal[];
  comment?: string;
  attributes: Record<string, string | number>;
  cycleTime?: number;
}

export interface DbcValueEntry {
  id: number;
  name: string;
  values: Map<number, string>;
}

export interface DbcFile {
  version?: string;
  nodes: string[];
  messages: DbcMessage[];
  messageComments: Map<number, string>;
  nodeComments: Map<string, string>;
  valueTables: Map<string, Map<number, string>>;
  signalValueTables: Map<string, Map<number, string>>;
  attributes: Record<string, string | number>;
}

export type DiffKind = 'added' | 'removed' | 'changed' | 'unchanged';

export interface FieldChange {
  field: string;
  old: string;
  new: string;
}

export interface SignalDiff {
  name: string;
  kind: DiffKind;
  changes: FieldChange[];
}

export interface MessageDiff {
  id: number;
  name: string;
  kind: DiffKind;
  changes: FieldChange[];
  signals: SignalDiff[];
}

export interface ValueTableDiff {
  name: string;
  kind: DiffKind;
  changes: FieldChange[];
}

export interface NodeDiff {
  name: string;
  kind: DiffKind;
}

export interface AttributeDiff {
  name: string;
  kind: DiffKind;
  changes: FieldChange[];
}

export interface DiffSummary {
  messagesAdded: number;
  messagesRemoved: number;
  messagesChanged: number;
  signalsAdded: number;
  signalsRemoved: number;
  signalsChanged: number;
  attributesChanged: number;
  valueTablesChanged: number;
  nodesChanged: number;
}

export interface DbcDiff {
  messages: MessageDiff[];
  valueTables: ValueTableDiff[];
  nodes: NodeDiff[];
  attributes: AttributeDiff[];
  summary: DiffSummary;
}
