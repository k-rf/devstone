import { objectEntries } from "@devstone/libs-util";
import StyleDictionary from "style-dictionary";
import {
  type Config,
  type Format,
  type PlatformConfig,
  type Transform,
} from "style-dictionary/types";

import { createTokenDictionary } from "./create-token-dictionary.js";
import { DESIGN_SYSTEM_TRANSFORM_GROUP } from "./design-system-transform-group.js";
import { DESIGN_SYSTEM_TRANSFORMS } from "./transforms/index.js";
import { type CompileDesignTokensOptions } from "./types.js";

const normalizePlatforms = (
  platforms: Readonly<Record<string, PlatformConfig>>,
): Readonly<Record<string, PlatformConfig>> =>
  Object.fromEntries(
    objectEntries(platforms).map(([platformName, platformConfig]) => [
      platformName,
      platformConfig.transformGroup === undefined && platformConfig.transforms === undefined
        ? { ...platformConfig, transformGroup: DESIGN_SYSTEM_TRANSFORM_GROUP }
        : platformConfig,
    ]),
  );

const toTransformHooks = (
  customTransforms: readonly Transform[] | undefined,
): Readonly<Record<string, Omit<Transform, "name">>> =>
  Object.fromEntries(
    (customTransforms ?? []).map((transform) => {
      const { name, ...transformConfig } = transform;
      return [name, transformConfig];
    }),
  );

const toFormatHooks = (
  customFormats: readonly Format[] | undefined,
): Readonly<Record<string, Format["format"]>> =>
  Object.fromEntries(
    (customFormats ?? []).map((customFormat) => [customFormat.name, customFormat.format]),
  );

/**
 * Style Dictionary v5 インスタンスを初期化して返します。
 * 共通の `devstone/css` Transform Group に加え、呼び出し側から渡された Format / Transform を
 * インスタンススコープ（`hooks`）へ登録します。
 * @param options - コンパイルおよびフォーマットの実行オプション
 * @returns 初期化済みの Style Dictionary インスタンス
 */
export const createStyleDictionary = async (
  options: CompileDesignTokensOptions,
): Promise<StyleDictionary> => {
  const dictionary = createTokenDictionary({
    primitives: options.primitives,
    themes: options.themes,
  });

  const config: Config = {
    usesDtcg: true,
    // @ts-expect-error @terrazzo/token-types の TokenTree と style-dictionary の DesignTokens（$type?: string / exactOptionalPropertyTypes）の型定義差異を吸収
    tokens: dictionary,
    platforms: { ...normalizePlatforms(options.platforms) },
    hooks: {
      transformGroups: {
        [DESIGN_SYSTEM_TRANSFORM_GROUP]: [...DESIGN_SYSTEM_TRANSFORMS],
      },
      transforms: { ...toTransformHooks(options.transforms) },
      formats: { ...toFormatHooks(options.formats) },
    },
    ...(options.log === undefined ? {} : { log: { ...options.log } }),
  };

  const styleDictionary = new StyleDictionary(config);
  await styleDictionary.hasInitialized;
  return styleDictionary;
};
