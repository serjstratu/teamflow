import { Controller } from '@nestjs/common'

import { WorkspacesService } from './workspaces.service.js'

@Controller('api/workspaces')
export class WorkspacesController {
    constructor(private readonly workspacesService: WorkspacesService) {}
}