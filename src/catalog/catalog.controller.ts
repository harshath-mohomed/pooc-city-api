import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators';
import { CatalogService } from './catalog.service';
import { CatalogQuery } from './dto/catalog-query.dto';
import {
  PublicProductDto,
  PublicProductPageDto,
} from './dto/catalog-response.dto';

@ApiTags('catalog')
@Public()
@Controller('products')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @ApiOkResponse({ type: PublicProductPageDto })
  list(@Query() query: CatalogQuery) {
    return this.catalog.list(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: PublicProductDto })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.get(id);
  }
}
