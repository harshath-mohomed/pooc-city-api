import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators';
import { ListProductsQuery } from './dto/list-products.query';
import {
  CreateProductDto,
  UpdatePriceDto,
  UpdateProductDto,
  UpdateStockDto,
} from './dto/product.dto';
import { ProductDto, ProductPageDto } from './dto/product-response.dto';
import { ProductsService } from './products.service';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB, as on the product form

@ApiTags('admin / products')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOkResponse({ type: ProductPageDto })
  list(@Query() query: ListProductsQuery) {
    return this.products.list(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductDto })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.get(id);
  }

  @Post()
  @ApiCreatedResponse({ type: ProductDto })
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: ProductDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(id, dto);
  }

  @Patch(':id/price')
  @ApiOkResponse({ type: ProductDto })
  setPrice(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePriceDto,
  ) {
    return this.products.setPrice(id, dto.price);
  }

  @Patch(':id/stock')
  @ApiOkResponse({ type: ProductDto })
  setStock(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStockDto,
  ) {
    return this.products.setStock(id, dto.stock_qty);
  }

  @Post(':id/image')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOkResponse({
    type: ProductDto,
    description: 'The item, with image_url set to a path on this server.',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    }),
  )
  uploadImage(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
  ) {
    if (!file) {
      throw new BadRequestException({
        code: 'FILE_REQUIRED',
        message: 'Send the image in a form field named "file".',
      });
    }
    return this.products.setImage(id, file.buffer);
  }

  @Delete(':id/image')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The image is removed.' })
  async removeImage(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.products.removeImage(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The item is hidden, not removed.' })
  async hide(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.products.hide(id);
  }
}
