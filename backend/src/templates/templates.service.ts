import { Injectable, NotFoundException } from '@nestjs/common'
import { initialCatalog, latest, matchesSearch, unitGroup, type Status } from '../../../src/catalog.js'

@Injectable()
export class TemplatesService {
  list(query: string, status?: Status) {
    return initialCatalog
      .filter(template => (!status || template.status === status) && matchesSearch(template, query))
      .sort((a, b) => latest(b).date.localeCompare(latest(a).date))
      .map(({ history, ...template }) => ({ ...template, unitGroup: unitGroup(template.unit), currentVersion: history[0] }))
  }

  find(id: string) {
    const template = initialCatalog.find(entry => entry.id === id)
    if (!template) throw new NotFoundException('Plantilla no encontrada')
    return template
  }
}
