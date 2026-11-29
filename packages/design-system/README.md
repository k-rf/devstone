<!-- cspell:words Mantine -->

# Design System

W3C DTCG（Design Tokens Community Group）仕様と Style Dictionary v5・Chakra UI v3 をベースにした、
プロジェクト共通のデザインシステムです。

## 💡 設計思想

視覚・体験のデザイン原則およびトークン設計の指針については、[`DESIGN.md`](./DESIGN.md) を参照してください。
技術・アーキテクチャ面では、以下の 3 つの思想に基づいています。

1. **コードを単一情報源（SSoT）とするトークン管理**
   デザイントークンは Figma 等の外部ツールではなく、W3C DTCG 準拠の TypeScript コードを
   一次ソース（SSoT）として管理します。
2. **型システムによる厳格なトークン制約**
   `@terrazzo/token-types` をベースに、末端トークンへの `$type` 明記ルール、`$type` 別の
   エイリアスパス自動補完（Template Literal Types）、およびテーマ間の構造一致を強制する
   `ThemeContract` 型を提供し、不正な定義や不整合をコンパイル時に防ぎます。
3. **関心の分離と一方向の依存関係**
   トークン定義層（`@devstone/design-system-tokens`）と共通コンパイル基盤
   （`@devstone/design-system-compiler`）を特定の UI ライブラリから独立させ、
   Chakra UI v3 や将来の別 UI ライブラリ（Mantine 等）ごとに Format のみを差し替えて
   ビルド時に変換できる一方向の依存関係を保ちます。

---

## 📐 パッケージ構成と役割

`packages/design-system/` 配下は、以下の 3 パッケージ構成で管理されています。

| ディレクトリ                      | パッケージ名                       | 役割・責務                                                                     |
| :-------------------------------- | :--------------------------------- | :----------------------------------------------------------------------------- |
| `packages/design-system/tokens`   | `@devstone/design-system-tokens`   | UI フレームワーク・ビルドツール非依存の純粋なデザイントークン SSoT パッケージ  |
| `packages/design-system/compiler` | `@devstone/design-system-compiler` | Style Dictionary v5 ベースの UI ライブラリ非依存な共通トークンコンパイル基盤   |
| `packages/design-system/react`    | `@devstone/design-system-react`    | Chakra UI v3 向け Format・生成システム、Provider、UI コンポーネント、Storybook |

### `@devstone/design-system-tokens` (`packages/design-system/tokens`)

- UI フレームワーク・ビルドツール非依存の純粋なデザイントークンパッケージ。
- `@terrazzo/token-types` をベースに、以下の型安全機構を提供：
  - 末端トークンへの `$type` 明記ルール
  - `$type` 別のエイリアスパス自動補完（Template Literal Types）
  - テーマ間の構造一致を強制する `ThemeContract` 型
- Primitive トークンと、Light / Dark それぞれの純粋な DTCG テーマツリー
  （Semantic トークン）を定義。

### `@devstone/design-system-compiler` (`packages/design-system/compiler`)

- Style Dictionary v5 を内包し、UI ライブラリ固有知識を持たない共通ビルド・フォーマット基盤を提供。
- DTCG 2025.10 トークン（OKLCH・`dimension`・`duration`・`fontFamily`・`cubicBezier`）を
  CSS 互換値へ変換する共通 Transform Group（`devstone/css`）と、Primitive / Theme 衝突を
  防ぐ統合辞書・パス解析ヘルパーを提供。
- 呼び出し側の各 UI パッケージから任意の `formats` / `transforms` / `platforms` を差し込める。

### `@devstone/design-system-react` (`packages/design-system/react`)

- ビルド時に `@devstone/design-system-compiler` へ Chakra UI v3 向けカスタム Format
  （`chakra/typescript`）を渡し、Primitive（`primitive.*`）とモード対応 Semantic トークンを
  `src/system/generated/chakra-tokens.ts` として生成（ランタイムバンドルには Style Dictionary を含めない）。
- 生成されたトークンを適用する Chakra `SystemContext`・Provider、UI コンポーネント、および Storybook を提供。

---

## 🔗 パッケージ依存関係

```mermaid
graph TD
    tokens["@devstone/design-system-tokens (packages/design-system/tokens)"]
    compiler["@devstone/design-system-compiler (packages/design-system/compiler)"]
    react["@devstone/design-system-react (packages/design-system/react)"]
    apps["Applications (apps/*)"]

    compiler -->|DTCG トークン・型を参照| tokens
    react -->|ビルド時に変換基盤を利用（devDependencies）| compiler
    react -->|テーマ型・定義を参照| tokens
    apps -->|Provider・UI コンポーネントを利用| react
```

---

## 🔄 データの流れ

```mermaid
graph TD
    subgraph tokens_pkg["@devstone/design-system-tokens"]
        types["@terrazzo/token-types ベースの型定義 ($type 明記 / エイリアス補完 / ThemeContract)"]
        primitives["Primitive トークン (DTCG)"]
        themes["Semantic テーマツリー: Light / Dark (DTCG)"]

        types -->|型制約・自動補完| primitives
        types -->|型制約・ThemeContract 検証| themes
        primitives -->|$type 別エイリアス参照| themes
    end

    subgraph compiler_pkg["@devstone/design-system-compiler (Style Dictionary v5)"]
        dictionary["統合辞書構築・DTCG 値変換 (devstone/css)"]
    end

    subgraph react_pkg["@devstone/design-system-react"]
        format["Chakra カスタム Format (ビルド時生成)"]
        system["Chakra UI v3 createSystem (tokens / semanticTokens)"]
        ui["Provider / UI コンポーネント / Storybook"]

        format -->|chakra-tokens.ts 生成| system
        system --> ui
    end

    apps["apps/* (各アプリケーション)"]

    primitives -->|DTCG トークンを入力| dictionary
    themes -->|DTCG テーマを入力| dictionary
    dictionary -->|変換済み辞書・参照情報| format
    ui --> apps
```
