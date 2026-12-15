# Agent Guidelines for Mudlet API Definition

When writing or updating Mudlet API type declarations in this package, adhere tightly to the constraints enforced by TypeScriptToLua (TSTL).

## 1. Context Separation (`@noSelfInFile` / `@noSelf`)
Mudlet global functions are exposed in the raw namespace, meaning they are invoked with standard dot notation `send("text")` or `db:create("name", {})`.
In Lua, object methods invoked using the `:` syntax automatically pass a hidden `self` parameter. TSTL matches this behavior by default for class methods and namespace functions.
- For all top-level global API functions, you **must** use `/** @noSelfInFile */` at the top of the file to guarantee that `functionName()` transpile cleanly without implicitly receiving a self reference.
- For specific tables carrying regular functions instead of methods, apply `/** @noSelf */` appropriately.

## 2. Multi-return Values
Mudlet functions and standard Lua globals sometimes return multiple values (e.g. `string.gsub` returns the string and substitution count). TSTL supports multiple returns natively.
Define multi-return types by specifying a tuple structure wrapped with a specialized Lua multi-return mapping. 
**CRITICAL**: Because `@typescript-to-lua/language-extensions` is itself an ambient declaration package (it has no top-level ES module exports), you CANNOT use `import("@typescript-to-lua/language-extensions").LuaMultiReturn`. 
Instead, simply ensure `"types": ["@typescript-to-lua/language-extensions"]` is in your `tsconfig.json` and use `LuaMultiReturn` globally:
```typescript
// Do not use import(...) syntax or the file will break
declare function sendIrc(target: string, message: string): LuaMultiReturn<[boolean | null, string]>;
```

## 3. Strict Naming and Organization
Since Mudlet API surfaces are massive, organize types logically:
- Group into namespaces where possible (e.g., `declare namespace db { function create(...) }`).
- Retain exact signature casing specified by the [Mudlet Wiki](https://wiki.mudlet.org/w/Category:Mudlet_API).

## 4. Avoiding TS Emit Artifacts
This is purely a definition package (`.d.ts` format). We do not require TSTL to emit logic code, because this package exists to be imported across a user's workspaces. Use `declare` everywhere.

## 5. Lua Types vs JS Types
- Avoid utilizing JS primitives that don't gracefully map to Lua (e.g., Symbol, Map, Set) unless polyfilled.
- Prefer explicit index signatures representing Lua tables (e.g. `Record<string, any>` or `Record<number, string>`) for returned structures.

## 6. Mudlet Variadic Functions with Trailing Optionals
Mudlet heavily relies on flexible variadic functions (`...`) paired with trailing optional arguments (such as `sendAll("cmd1", "cmd2", false)`, where `false` prevents the echo).
In standard TypeScript, an optional argument cannot follow a rest array `...args: string[]`. Always mitigate this by defining overloads exploiting TypeScript tuple rest mappings instead:
```typescript
declare function sendAll(...commands: string[]): void;
declare function sendAll(...args: [...string[], boolean]): void;
declare function sendAll(delay: number, ...commands: string[]): void;
declare function sendAll(delay: number, ...args: [...string[], boolean]): void;
```

## 7. Callbacks vs Evaluation Strings
Historically, Mudlet APIs like `tempTimer` or `tempAlias` accepted strings to be evaluated as Lua code (e.g. `tempTimer(1, "echo('test')")`). Recent enhancements in the engine allow for direct functions/closures to be provided.
To support both legacy patterns (often necessary for complex environments) and modern closure-based actions, always type callback arguments as `string | (() => void)`.
*Example: `declare function tempTimer(time: number, code: string | (() => void)): number;`*

## 8. Extending Lua Standard Libraries (e.g., `string`, `table`)
Mudlet injects many helper functions into the standard `string` and `table` Lua namespaces (e.g. `string.split`, `table.update`).
Because Lua strings share a metatable with the `string` namespace, `myStr:split(",")` is identical to `string.split(myStr, ",")`.
To correctly supply typings for this in TypeScript, you must extend both the `String` (instance) and `StringConstructor` (namespace) interfaces!
```typescript
declare interface String {
    // Allows: myString.split(",")
    split(delimiter?: string): string[];
}
declare interface StringConstructor {
    // Allows: String.split(myString, ",") -> emitted as string.split()
    split(str: string, delimiter?: string): string[];
}
```

Conversely, the `table` library in Lua works differently. TSTL natively translates array functions (like `[].push(2)`) to `table.insert`, but does *not* expose a global `table` namespace in TypeScript out-of-the-box. To add Mudlet-specific global table operators like `table.contains(tbl, val)`, you must define a custom `declare namespace table` block:
```typescript
declare namespace table {
    function contains(tbl: object, value: any): boolean;
    function update(table1: object, table2: object): object;
}
```
