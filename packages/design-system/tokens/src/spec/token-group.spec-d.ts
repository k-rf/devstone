import { describe, expectTypeOf, it } from "vitest";

import { type DtcgToken } from "./dtcg-token.js";
import { type TokenGroup } from "./token-group.js";
import { type TokenTree } from "./token-tree.js";

interface SampleContractShape {
  readonly color: {
    readonly primary: DtcgToken & { readonly $type: "color" };
  };
  readonly spacing: {
    readonly sm: DtcgToken & { readonly $type: "dimension" };
  };
}

type SampleContract = TokenGroup<SampleContractShape>;

describe("正常系", () => {
  it("ネストした契約型のすべてのグループ階層へ $description が付与され TokenTree を満たすこと", () => {
    const described = {
      $description: "Contract root",
      color: {
        $description: "Color group",
        primary: {
          $type: "color",
          $value: "#3b82f6",
          $description: "Primary leaf",
        },
      },
      spacing: {
        sm: {
          $type: "dimension",
          $value: { value: 0.5, unit: "rem" },
        },
      },
    } as const satisfies SampleContract;

    expectTypeOf(described).toExtend<SampleContract>();
    expectTypeOf(described).toExtend<TokenTree>();
    expectTypeOf<SampleContract>().toExtend<TokenTree>();
  });

  it("TokenGroup を二重適用・ネスト適用しても $description の型が壊れず冪等に維持されること", () => {
    type DoubleApplied = TokenGroup<SampleContract>;
    type NestedApplied = TokenGroup<{
      readonly section: SampleContract;
    }>;

    expectTypeOf<DoubleApplied["$description"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<DoubleApplied["color"]["$description"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<NestedApplied["section"]["$description"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<DoubleApplied>().toExtend<TokenTree>();
    expectTypeOf<NestedApplied>().toExtend<TokenTree>();
  });
});

describe("異常系", () => {
  it("グループ階層に不正な型の $description を指定した場合は TokenGroup を満たさないこと", () => {
    type InvalidRootDescription = Omit<SampleContract, "$description"> & {
      readonly $description: 123;
    };
    type InvalidNestedDescription = Omit<SampleContract, "color"> & {
      readonly color: Omit<SampleContract["color"], "$description"> & {
        readonly $description: 123;
      };
    };

    expectTypeOf<InvalidRootDescription>().not.toExtend<SampleContract>();
    expectTypeOf<InvalidNestedDescription>().not.toExtend<SampleContract>();
  });

  it("非オブジェクト型を TokenGroup の型引数に指定した場合はコンパイルエラーになること", () => {
    // @ts-expect-error TokenGroup の型引数はオブジェクト型のみ許容する
    type InvalidPrimitiveGroup = TokenGroup<string>;

    expectTypeOf<InvalidPrimitiveGroup>().toExtend<object>();
  });
});
