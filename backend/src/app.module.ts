import { Module } from '@nestjs/common'
import { TemplatesModule } from './templates/templates.module.js'

@Module({ imports: [TemplatesModule] })
export class AppModule {}
