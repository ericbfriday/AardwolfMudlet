/** @noSelfInFile */

declare function cecho(message: string): void;
declare function send(command: string, log?: boolean): void;
declare function exists(name: string, type: string): number;
declare function permGroup(name: string, itemtype: string, parent?: string): number;
declare function permAlias(name: string, parent: string, pattern: string, script: string): number;
declare function permRegexTrigger(name: string, parent: string, pattern: string[], script: string): number;
declare function permTimer(name: string, parent: string, seconds: number, script: string): number;
declare function enableTimer(name: string): boolean;
declare function disableTimer(name: string): boolean;
declare function killTimer(id: string | number): void;
declare function tempTimer(seconds: number, func: () => void): number;
declare function registerNamedTimer(name: string, delay: number, func: () => void, recurring?: boolean): void;
declare function registerNamedEventHandler(namespace: string, handlerName: string, event: string, func: (...args: any[]) => void): void;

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
