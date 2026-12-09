import { FileSystem } from "@effect/platform";
import { SystemError } from "@effect/platform/Error";
import { Effect } from "effect";
import { vol } from "memfs";

const runFs = <A>(
  method: keyof FileSystem.FileSystem,
  pathString: string,
  operation: () => A,
): Effect.Effect<A, SystemError> =>
  Effect.try({
    try: operation,
    catch: (error) =>
      new SystemError({
        reason: "Unknown",
        module: "FileSystem",
        method: method,
        pathOrDescriptor: pathString,
        cause: error,
      }),
  });

/**
 * テスト用のインメモリ FileSystem モックレイヤー（memfs ベース）。
 */
export const FileSystemMock = FileSystem.layerNoop({
  exists: (pathString) => runFs("exists", pathString, () => vol.existsSync(pathString)),
  readFileString: (pathString) =>
    runFs("readFileString", pathString, () => vol.readFileSync(pathString, "utf8") as string),
});
