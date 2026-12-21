declare module 'node-routeros' {
  export interface RouterOSConfig {
    host: string;
    user: string;
    password: string;
    port?: number;
    timeout?: number;
    keepalive?: boolean;
  }

  export class RouterOSAPI {
    constructor(config: RouterOSConfig);
    connect(): Promise<this>;
    close(): Promise<void>;
    write(command: string | string[], params?: string[]): Promise<Record<string, string>[]>;
  }
}
