import { CURRENT_SAVE_VERSION, type SaveData, type SaveDataV1, type SaveDataV3 } from './schema'

export class SaveError extends Error {}

/**
 * Migration from version N to N+1, keyed by N.
 * When the save shape changes: bump CURRENT_SAVE_VERSION, add SaveDataV{N+1} in schema.ts,
 * add a step here, and add a fixture test proving an old save still loads.
 * Never edit a released step.
 */
type Step = (old: Record<string, unknown>) => Record<string, unknown>
export const MIGRATIONS: Record<number, Step> = {
  // v2 adds the player's place inside the current episode.
  1: (v1) => ({ ...v1, version: 2, story: { ...(v1.story as SaveDataV1['story']), checkpoint: null } }),
  // v3 adds club tournaments and puzzles.
  2: (v2) => ({
    ...v2,
    version: 3,
    career: { ...(v2.career as SaveDataV1['career']), tournament: null, results: [] },
    training: { solved: {} },
  }),
  // v4 adds everything in a tournament that isn't the pairings.
  3: (v3) => {
    const career = v3.career as SaveDataV3['career']
    const t = career.tournament
    return {
      ...v3,
      version: 4,
      career: {
        ...career,
        tournament: t && {
          ...t, id: 'v3', stage: 'wall', seed: 1, bye: null, minutes: 0, done: [], ready: { guards: 0, hints: 0, scouted: null }, games: [], playoff: null,
        },
        results: career.results.map((r) => ({ ...r, prizes: [] })),
      },
    }
  },
}

export function migrate(raw: unknown, migrations: Record<number, Step> = MIGRATIONS, target = CURRENT_SAVE_VERSION): SaveData {
  if (typeof raw !== 'object' || raw === null) throw new SaveError('Save is not an object')
  let data = raw as Record<string, unknown>
  let version = data.version
  if (!Number.isInteger(version) || (version as number) < 1) throw new SaveError(`Invalid save version: ${String(version)}`)
  if ((version as number) > target) {
    throw new SaveError(`Save is from a newer version of the game (v${version}, this build supports v${target})`)
  }
  while ((version as number) < target) {
    const step = migrations[version as number]
    if (!step) throw new SaveError(`No migration from save v${version}`)
    data = step(data)
    if (data.version !== (version as number) + 1) throw new SaveError(`Migration from v${version} did not advance version`)
    version = data.version
  }
  return data as unknown as SaveData
}
