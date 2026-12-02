import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common'
import { states, type Status } from '../../../src/catalog.js'
import { TemplatesService } from './templates.service.js'

@Controller('plantillas')
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get()
  list(@Query('q') query: unknown, @Query('estado') status: unknown) {
    if (query !== undefined && (typeof query !== 'string' || query.length > 200)) {
      throw new BadRequestException('q debe ser un texto de hasta 200 caracteres')
    }
    if (status !== undefined && !states.includes(status as Status)) {
      throw new BadRequestException('Estado de plantilla inválido')
    }
    return this.templates.list(typeof query === 'string' ? query : '', status as Status | undefined)
  }

  @Get(':id')
  find(@Param('id') id: string) {
    return this.templates.find(id)
  }

  @Get(':id/versiones')
  versions(@Param('id') id: string) {
    return this.templates.find(id).history
  }
}
