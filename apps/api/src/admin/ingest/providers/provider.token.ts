export const GAMEPIX_PROVIDER = Symbol('GAMEPIX_PROVIDER');
export const GAMEDISTRIBUTION_PROVIDER = Symbol('GAMEDISTRIBUTION_PROVIDER');
export const GAMEMONETIZE_PROVIDER = Symbol('GAMEMONETIZE_PROVIDER');

export interface IngestProvider {
  run(runId: string, input?: unknown): Promise<void>;
}
