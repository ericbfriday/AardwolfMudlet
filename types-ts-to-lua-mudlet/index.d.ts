// Mudlet standard globals do not use `self`. Namespace definitions below are decorated with @noSelf if they require dot syntax.
declare function cecho(message: string): void;
declare function cecho(windowName: string, message: string): void;

declare function decho(message: string): void;
declare function decho(windowName: string, message: string): void;

declare function hecho(message: string): void;
declare function hecho(windowName: string, message: string): void;

declare function echo(message: string): void;
declare function echo(windowName: string, message: string): void;

declare function send(command: string, log?: boolean): void;

declare function sendAll(...commands: string[]): void;
declare function sendAll(...args: [...string[], boolean]): void;
declare function sendAll(delay: number, ...commands: string[]): void;
declare function sendAll(delay: number, ...args: [...string[], boolean]): void;

declare function syslog(text: string): void;
declare function openUrl(url: string): void;

declare function print(text: string): void;
declare function printCmdLine(text: string): void;

declare function expandAlias(alias: string, echo?: boolean): void;
declare function clearCmdLine(): void;
declare function exists(name: string, type: string): number;
declare function permGroup(name: string, itemtype: string, parent?: string): number;
declare function permAlias(name: string, parent: string, pattern: string, script: string): number;
declare function permRegexTrigger(name: string, parent: string, pattern: string[], script: string): number;
declare function permTimer(name: string, parent: string, seconds: number, script: string): number;
declare function enableTimer(name: string): boolean;
declare function disableTimer(name: string): boolean;
declare function killTimer(id: string | number): void;
declare function tempTimer(seconds: number, func: string | (() => void)): number;
declare function registerNamedTimer(name: string, delay: number, func: string | (() => void), recurring?: boolean): void;
declare function registerNamedEventHandler(namespace: string, handlerName: string, event: string, func: (...args: any[]) => void): void;

declare function tempRegexTrigger(regex: string, func: string | (() => void), expireAfter?: number): number;
declare function tempAlias(regex: string, func: string | (() => void)): number;
declare function tempComplexRegexTrigger(
    name: string,
    regex: string,
    code: string | (() => void),
    multiline?: boolean,
    fgColor?: number,
    bgColor?: number,
    filter?: boolean,
    matchAll?: boolean,
    highlightFgColor?: number,
    highlightBgColor?: number,
    playSoundFile?: string,
    fireLength?: number,
    lineDelta?: number,
    expireAfter?: number
): number;

declare function enableAlias(nameOrId: string | number): boolean;
declare function disableAlias(nameOrId: string | number): boolean;
declare function killAlias(nameOrId: string | number): void;

declare function enableTrigger(nameOrId: string | number): boolean;
declare function disableTrigger(nameOrId: string | number): boolean;
declare function killTrigger(nameOrId: string | number): void;

declare function enableKey(nameOrId: string | number): boolean;
declare function disableKey(nameOrId: string | number): boolean;
declare function killKey(nameOrId: string | number): void;

// --- Networking ---
declare function connectToServer(host: string, port: number, save?: boolean): void;
declare function disconnect(): void;
declare function sendGMCP(message: string): void;
declare function sendIrc(target: string, message: string): LuaMultiReturn<[boolean | null | undefined, string]>;
declare function sendSocket(data: string): void;
declare function downloadFile(saveto: string, url: string): void;

declare function installPackage(location: string): void;
declare function uninstallPackage(name: string): void;

declare function installModule(location: string): void;
declare function uninstallModule(moduleName: string): void;
declare function reloadModule(moduleName: string): void;
declare function getModulePath(moduleName: string): string;

// --- Global String Utils ---
declare function addWordToDictionary(word: string): boolean;
declare function cecho2string(formattedText: string): string;
declare function decho2string(formattedText: string): string;
declare function f(str: string): string;
declare function getDictionaryWordList(): string[];
declare function hecho2string(formattedText: string): string;
declare function removeWordFromDictionary(word: string): void;
declare function spellCheckWord(word: string, customDictionary?: boolean): boolean;
declare function spellSuggestWord(word: string, customDictionary?: boolean): string[];

declare interface String {
    cut(maxLen: number): string;
    enclose(): string;
    ends(suffix: string): boolean;
    findPattern(pattern: string): string | undefined;
    patternEscape(): string;
    split(delimiter?: string): string[];
    starts(prefix: string): boolean;
    title(): string;
}

declare interface StringConstructor {
    cut(string: string, maxLen: number): string;
    enclose(string: string): string;
    ends(string: string, suffix: string): boolean;
    findPattern(text: string, pattern: string): string | undefined;
    genNocasePattern(template: string): string;
    patternEscape(str: string): string;
    split(string: string, delimiter?: string): string[];
    starts(string: string, prefix: string): boolean;
    title(string: string): string;
}

declare const matches: string[];

interface Vitals {
    hp?: string | number;
    mana?: string | number;
    moves?: string | number;
}

interface Maxstats {
    maxhp?: string | number;
    maxmana?: string | number;
    maxmoves?: string | number;
}

// --- Table Utilities ---
/** @noSelf */
declare namespace table {
    function collect(tbl: object, func: (key: any, value: any) => any): object;
    function complement(table1: object, table2: object): object;
    function concat(table: any[], delimiter?: string, startingindex?: number, endingindex?: number): string;
    function contains(t: object, value: any): boolean;
    function deepcopy<T>(table: T): T;
    function intersection(table1: object, table2: object): object;
    function insert(table: any[], value: any): void;
    function insert(table: any[], pos: number, value: any): void;
    function index_of(table: any[], value: any): number | undefined;
    function is_empty(table: object): boolean;
    function keys(table: object): string[];
    function load(location: string, table: object): void;
    function matches(tbl: object, pattern: string, check_keys?: boolean): object;
    function maxn(table: any[]): number;
    function n_collect(tbl: any[], func: (value: any) => any): any[];
    function n_filter(table: any[], func: (element: any, index?: number, tbl?: any[]) => boolean): any[];
    function n_flatten(table: any[]): any[];
    function n_matches(tbl: any[], pattern: string): any[];
    function n_union(table1: any[], table2: any[]): any[];
    function n_complement(table1: any[], table2: any[]): any[];
    function n_intersection(table1: any[], table2: any[]): any[];
    function pickle(table: object): string;
    function remove(table: any[], value_position: number): void;
    function save(location: string, table: object): void;
    function sort(table: any[], comp?: (a: any, b: any) => boolean): void;
    function size(t: object): number;
    function unpickle(tblStr: string): object;
    function update(table1: object, table2: object): object;
    function union(table1: object, table2: object, ...args: object[]): object;
}

declare function spairs<T extends object>(tbl: T, sortFunction?: (t: T, a: any, b: any) => boolean): any;

// --- UI Objects ---
declare function createLabel(name: string, Xpos: number, Ypos: number, width: number, height: number, fillBackground: number, enableClickthrough?: number): void;
declare function createLabel(windowName: string, name: string, Xpos: number, Ypos: number, width: number, height: number, fillBackground: number, enableClickthrough?: number): void;
declare function createGauge(name: string, width: number, height: number, Xpos: number, Ypos: number, gaugeText: string, r: number, g: number, b: number, orientation?: number): void;
declare function createGauge(windowName: string, name: string, width: number, height: number, Xpos: number, Ypos: number, gaugeText: string, r: number, g: number, b: number, orientation?: number): void;
declare function createGauge(name: string, width: number, height: number, Xpos: number, Ypos: number, gaugeText: string, colorName: string, orientation?: number): void;
declare function createGauge(windowName: string, name: string, width: number, height: number, Xpos: number, Ypos: number, gaugeText: string, colorName: string, orientation?: number): void;

declare function setLabelStyleSheet(labelName: string, css: string): void;
declare function setLabelClickCallback(labelName: string, luaFunctionName: string, ...args: any[]): void;
declare function setGaugeStyleSheet(gaugeName: string, css: string, cssback?: string, csstext?: string): void;
declare function setGaugeText(gaugeName: string, css: string, text: string): void;
declare function setGaugeText(gaugeName: string, gaugeText: string, r?: number, g?: number, b?: number): void;

declare function echoPopup(text: string, commands: (string | (() => void))[], hints: string[], useCurrentFormatElseDefault?: boolean): void;
declare function echoPopup(windowName: string, text: string, commands: (string | (() => void))[], hints: string[], useCurrentFormatElseDefault?: boolean): void;

declare function moveWindow(windowName: string, x: number, y: number): void;
declare function resizeWindow(windowName: string, width: number, height: number): void;

interface Status {
    state?: string | number;
    pos?: string;
    enemy?: string;
    enemypct?: string | number;
}

interface MudletGMCPChar {
    vitals?: Vitals;
    Vitals?: Vitals;
    maxstats?: Maxstats;
    Maxstats?: Maxstats;
    status?: Status;
    Status?: Status;
}

interface MudletGMCP {
    char?: MudletGMCPChar;
    Char?: MudletGMCPChar;
}

declare const gmcp: MudletGMCP | undefined;

// --- Geyser UI Framework (Skeletal) ---
/** @noSelf */
declare namespace Geyser {
    interface GeyserObject {
        new(options: any): any;
    }
    const Label: GeyserObject;
    const MiniConsole: GeyserObject;
    const Gauge: GeyserObject;
    const Button: GeyserObject;
    const Container: GeyserObject;
    const HBox: GeyserObject;
    const VBox: GeyserObject;
    const Window: GeyserObject;
    const Mapper: GeyserObject;
}

// --- DB Framework (Skeletal) ---
interface MudletDB {
    create(name: string, schema: any): any;
    add(dbObj: any, sheetName: string, ...rows: any[]): void;
    set(field: any, val: any): any;
    query(dbObj: any, query: any): any[];
    fetch(dbObj: any): any[];
    merge_unique(dbObj: any, sheetName: string, ...rows: any[]): void;
    delete(query: any): void;
    close(): void;
}
declare const db: MudletDB;
