import yaml from 'js-yaml'
import type { ScenarioDefinition } from '../types'

// Vite supports ?raw imports for arbitrary file types
const scenarioFiles = import.meta.glob('./levels/*.yaml', { query: '?raw', import: 'default', eager: true })

export function loadAllScenarios(): ScenarioDefinition[] {
  const scenarios: ScenarioDefinition[] = []
  for (const [, raw] of Object.entries(scenarioFiles)) {
    try {
      const parsed = yaml.load(raw as string) as ScenarioDefinition
      scenarios.push(parsed)
    } catch (e) {
      console.error('Failed to parse scenario YAML:', e)
    }
  }
  return scenarios.sort((a, b) => a.id.localeCompare(b.id))
}

export function loadScenarioById(id: string): ScenarioDefinition | undefined {
  return loadAllScenarios().find(s => s.id === id)
}
