# DBC Diff — Comparador de arquivos DBC

Aplicação web para comparação visual de arquivos **DBC** (banco de dados de rede CAN da Vector). Carregue dois arquivos — a versão antiga (referência) e a nova — e veja de forma clara e organizada **tudo o que mudou** entre eles: mensagens, sinais, nós, atributos e tabelas de valores.

A comparação roda **inteiramente no navegador**, de forma **100% offline**. Nenhum arquivo é enviado para servidor algum.

---

## Índice

- [DBC Diff — Comparador de arquivos DBC](#dbc-diff--comparador-de-arquivos-dbc)
  - [Índice](#índice)
  - [Funcionalidades](#funcionalidades)
  - [Como usar](#como-usar)
  - [O que é comparado](#o-que-é-comparado)
    - [Detalhes de mensagens comparados](#detalhes-de-mensagens-comparados)
    - [Detalhes de sinais comparados](#detalhes-de-sinais-comparados)
  - [Convenções visuais](#convenções-visuais)
  - [Histórico de comparações](#histórico-de-comparações)
  - [Formatos DBC suportados](#formatos-dbc-suportados)
  - [Arquitetura e estrutura do código](#arquitetura-e-estrutura-do-código)
    - [Fluxo de dados](#fluxo-de-dados)
    - [Decisões de implementação](#decisões-de-implementação)
  - [Tecnologias](#tecnologias)
  - [Desenvolvimento local](#desenvolvimento-local)
  - [Limitações conhecidas](#limitações-conhecidas)

---

## Funcionalidades

- **Upload por arrastar e soltar** (drag-and-drop) ou clique, com campos distintos para o arquivo de referência (A) e o arquivo comparado (B).
- **Comparação automática**: ao carregar os dois arquivos, o diff é calculado e exibido imediatamente — sem botões ou etapas extras.
- **Resumo em cartões**:
  - Mensagens adicionadas / removidas / modificadas
  - Sinais adicionados / removidos / modificados
  - Total geral de diferenças
- **Lista de mensagens expandida por mensagem**, com código de cores conforme o tipo de mudança.
- **Detalhamento campo a campo** dentro de cada mensagem:
  - Nível de mensagem: nome, DLC, transmissor, cycle time, comentários, atributos definíveis (`BA_`).
  - Nível de sinal: fator, offset, bit inicial, comprimento, ordem de bytes, sinalização de sinal, unidade, mín/máx, multiplexação, comentários e atributos.
- **Aba "Outros"** para diferenças fora de mensagens/sinais:
  - Nós da rede (`BU_`) adicionados ou removidos
  - Atributos globais (`BA_DEF_` / `BA_`)
  - Tabelas de valores (`VAL_`), incluindo mudanças de descrição de valores (ex.: `"Closed"` → `"Fechada"`)
- **Filtros rápidos**: mostrar tudo, somente adicionados, somente removidos ou somente modificados.
- **Busca por nome** de mensagem ou de sinal.
- **Histórico local** das últimas comparações, salvo no navegador.
- Identificação de **ID estendido** (J1939 / CAN FD, IDs acima de `0x7FF`).

## Como usar

1. Abra a aplicação.
2. No painel esquerdo, carregue o **DBC antigo** (referência).
3. No painel direito, carregue o **DBC novo** (comparado).
4. O resultado aparece automaticamente:
   - Cartões de resumo no topo;
   - Lista de mensagens coloridas abaixo — clique em uma mensagem para expandir os detalhes;
   - Use os filtros (Tudo / Adicionados / Removidos / Modificados) e a busca para navegar em DBCs grandes.
5. Para comparar outro par de arquivos, remova os atuais (X nos cartões) e carregue novos.

## O que é comparado

| Elemento do DBC | Palavra-chave | Comparado |
| --- | --- | --- |
| Mensagens | `BO_` | Sim — nome, DLC, transmissor, comentário, cycle time, atributos |
| Sinais | `SG_` | Sim — fator, offset, bit inicial, comprimento, ordem de bytes, sinal, mín/máx, unidade, multiplexação, comentário, atributos |
| Nós | `BU_` | Sim — presença (adicionado/removido) |
| Tabelas de valores | `VAL_` | Sim — por mensagem+ sinal e globais; compara descrição de cada valor |
| Atributos globais | `BA_DEF_` / `BA_` | Sim |
| Comentários | `CM_` | Sim — de mensagens, sinais e nós |
| Versão | `VERSION` | Presente no parser (não destacada no diff) |

### Detalhes de mensagens comparados

- `name` — nome da mensagem
- `dlc` — tamanho em bytes
- `transmitter` — nó transmissor
- `cycleTime` — `GenMsgCycleTime` (via `BA_`)
- `comment` — comentário via `CM_ BO_`
- Atributos de mensagem definidos via `BA_`

### Detalhes de sinais comparados

- `startBit`, `length` — posição e largura em bits
- `byteOrder` — Intel (little-endian) ou Motorola (big-endian)
- `signed` — sinal com ou sem sinal
- `factor`, `offset` — escala e deslocamento físico
- `min`, `max` — faixa física válida
- `unit` — unidade de engenharia
- `multiplexerSwitch` — multiplexação (`M`, `m1`, `m2`...)
- `comment` — comentário via `CM_ SG_`
- Atributos de sinal definidos via `BA_`

## Convenções visuais

O padrão de cores segue a convenção clássica de diffs:

| Cor | Significado |
| --- | --- |
| 🟩 Verde | Adicionado no arquivo B (novo) |
| 🟥 Vermelho | Removido do arquivo A (antigo) |
| 🟨 Âmbar | Modificado entre A e B |
| ⬜ Cinza | Inalterado (contexto) |

Valores antigos aparecem **riscados** com fundo vermelho e o novo valor ao lado com fundo verde, precedidos por uma seta (`→`).

Cada mensagem é exibida com:

- Nome simbólico e ID em hexadecimal e decimal;
- Selo de classificação (Adicionado / Removido / Modificado / Inalterado);
- Contador de sinais com diferenças;
- Expansão com mudanças de campos, lista de sinais (com mesmo código de cores) e, dentro de cada sinal, as mudanças campo a campo.

## Histórico de comparações

Enquanto nenhum arquivo estiver carregado, a tela inicial lista as **comparações recentes**:

- Nome dos dois arquivos comparados;
- Contagens de mensagens adicionadas / removidas / modificadas;
- Data e hora da comparação (formato pt-BR);
- Botão **Limpar** para apagar todo o histórico.

O histórico é mantido no **localStorage do navegador** (máximo de 8 entradas, as mais recentes). Não há servidor envolvido: se você limpar os dados do navegador ou usar outro dispositivo/perfil, o histórico não será transferido.

## Formatos DBC suportados

O parser implementado cobre a sintaxe padrão de DBC da Vector:

- `VERSION` — versão do arquivo
- `NS_` / `BS_` — cabeçalhos (ignorados, sem impacto no diff)
- `BU_` — nós da rede
- `BO_` — frames/mensagens, incluindo IDs estendidos (29 bits, acima de `0x7FF`)
- `SG_` — sinais, incluindo multiplexação simples (`M`) e estendida (`mX`, `mM`)
- `CM_` — comentários de mensagens, sinais e nós (suporta strings com escapes `\"` e múltiplas linhas)
- `BA_DEF_` — definições de atributos
- `BA_` — valores de atributos globais, de mensagens (`BO_`) e de sinais (`SG_`), numéricos ou de texto
- `VAL_` — tabelas de valores de sinais (por mensagem+sinal) e globais (por nome)
- Comentários de linha `//` são removidos antes do processamento (variação comum em ferramentas de terceiros)

Valores numéricos como fator/offset aceitam decimais e negativos. Strings são tratadas com o escape padrão do DBC.

## Arquitetura e estrutura do código

Organização orientada a coesão: parser, motor de diff, persistência local e UI são módulos independentes.

```
src/
├── main.tsx                  # Bootstrap React
├── App.tsx                   # Tela principal: upload, resumo, filtros, abas, histórico
├── index.css                 # Tailwind (base, components, utilities)
├── lib/
│   ├── dbcParser.ts          # Parser de DBC (texto → estrutura tipada)
│   ├── dbcDiff.ts            # Motor de diff (duas estruturas → DbcDiff)
│   ├── history.ts            # Persistência do histórico em localStorage
│   ├── types.ts              # Tipos compartilhados (DbcFile, DbcDiff, etc.)
│   └── utils.ts              # Utilitário de merge de classes Tailwind (cn)
└── components/
    ├── FileDrop.tsx          # Zona de upload (drag-and-drop ou clique)
    ├── DiffShared.tsx        # Badges de tipo de mudança e linha de mudança de campo
    ├── MessageDiffList.tsx   # Lista expansível de mensagens com sinais e filtros
    └── MiscDiff.tsx          # Nós, atributos globais e tabelas de valores
```

### Fluxo de dados

1. **Leitura**: `File.text()` lê cada `.dbc` como texto (a leitura ocorre apenas no navegador).
2. **Parse**: `parseDbc()` transforma o texto em um objeto `DbcFile` — mensagens indexadas por ID, sinais por nome, além de nós, comentários, atributos e tabelas de valores.
3. **Diff**: `diffDbc()` compara dois `DbcFile` e devolve um `DbcDiff`:
   - Mensagens classificadas como adicionadas / removidas / modificadas / inalteradas;
   - Dentro de cada mensagem modificada, sinais classificados da mesma forma;
   - Mudanças de campo representadas como pares `{ old, new }` por propriedade;
   - Um resumo agregado (`DbcSummary`) para os cartões.
4. **Renderização**: `App` combina filtros e busca com o `DbcDiff` para montar a UI. Mensagens inalteradas aparecem como contexto e podem ser expandidas.

### Decisões de implementação

- **Parser próprio em TypeScript** em vez de biblioteca externa: controle total sobre a qualidade do erro, sem dependência binária e com suporte a construtores DBC menos comuns (multiplexação estendida, atributos customizados).
- **IDs como chave de mensagens**: mensagens são identificadas por ID (e não por nome), refletindo a semântica real do CAN. Mudança de nome com mesmo ID é reportada como modificação.
- **Diff imutável**: `diffDbc` não altera os objetos de entrada; o resultado é serializável (necessário para o histórico).
- **Histórico em localStorage**: comparações são leves (nomes + contagens), então guardar localmente mantém o app offline e sem custo de infraestrutura.

## Tecnologias

- [Vite](https://vitejs.dev/) — bundler e dev server
- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/) — estilização utilitária, tema escuro
- [Lucide React](https://lucide.dev/) — ícones
- [clsx](https://github.com/lukeed/clsx) + [tailwind-merge](https://github.com/dcastil/tailwind-merge) — composição de classes

Sem backend, sem banco de dados e sem chamadas de rede: tudo roda no navegador.

## Desenvolvimento local

Requisitos: Node.js 18+.

```bash
# instalar dependências
npm install

# rodar em modo desenvolvimento (hot reload)
npm run dev

# checagem de tipos
npm run typecheck

# build de produção
npm run build

# lint
npm run lint
```

O build gera os arquivos estáticos em `dist/`, prontos para hospedar em qualquer serviço de arquivos estáticos (Netlify, Vercel, GitHub Pages, S3, nginx, etc.).

## Limitações conhecidas

- **Formato**: apenas DBC textual padrão é suportado. Arquivos ARXML, KCD, LDF ou YAML não são lidos.
- **Multiplexação**: multiplexação simples e estendida são reconhecidas; hierarquias muito profundas de multiplexadores aninhados podem não ter todos os campos comparados.
- **Atributos de nó**: atributos definidos especificamente para nós (`BA_ ... BU_`) não são comparados individualmente — apenas a presença do nó.
- **Histórico**: limitado a 8 entradas no localStorage do navegador atual; não sincroniza entre dispositivos.
- **Sem exportação**: o resultado do diff não pode (ainda) ser exportado para PDF/CSV/relatório.

---

Desenvolvido para engenharia automotiva / redes CAN. Feedbacks e contribuições bem-vindos.
