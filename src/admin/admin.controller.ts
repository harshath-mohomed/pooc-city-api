import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators';

// Temporary: shows that the role guard works. Removed in B4.
@ApiTags('admin')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin')
export class AdminController {
  @Get('ping')
  ping() {
    return { ok: true };
  }
}
