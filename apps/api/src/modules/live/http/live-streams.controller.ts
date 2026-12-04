import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { DeleteReasonDto } from '../../../common/http/delete-reason.dto';
import { type Page, PageQueryDto } from '../../../common/http/pagination';
import {
  CurrentPrincipal,
  type Principal,
  ReqMeta,
  type RequestMeta
} from '../../../common/http/request-context';
import { PERMISSIONS } from '../../access/domain/permission-catalog';
import { Public, RequirePermissions } from '../../auth/http/auth.decorators';
import { ContentModule } from '../../content/content.module';
import {
  type LivePage,
  type LiveStreamAdminView,
  LiveStreamsService
} from '../application/live-streams.service';

class LiveStreamDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(180) title!: string;

  @ApiProperty({ description: 'Link da transmissão no YouTube ou o código do vídeo.' })
  @IsString()
  @MinLength(11)
  @MaxLength(500)
  video!: string;

  @ApiPropertyOptional({ description: 'Evento da agenda transmitido.' })
  @IsOptional()
  @IsUUID()
  eventId?: string;

  @ApiPropertyOptional({ description: 'Quando a transmissão deve começar (UTC).' })
  @IsOptional()
  @IsISO8601({ strict: true })
  scheduledFor?: string;
}

/** Transmissão ao vivo de jogos pelo YouTube (DT-109). */
@ApiTags('Ao vivo')
@Controller()
export class LiveStreamsController {
  constructor(private readonly live: LiveStreamsService) {}

  @Get('public/live-streams')
  @Public()
  publicPage(): Promise<LivePage> {
    return this.live.publicPage();
  }

  @Get('live-streams')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.liveManage)
  list(@Query() query: PageQueryDto): Promise<Page<LiveStreamAdminView>> {
    return this.live.list(query);
  }

  @Post('live-streams')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.liveManage)
  create(
    @CurrentPrincipal() actor: Principal,
    @Body() body: LiveStreamDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<LiveStreamAdminView> {
    return this.live.create(actor, body, meta);
  }

  @Put('live-streams/:id')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.liveManage)
  update(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: LiveStreamDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<LiveStreamAdminView> {
    return this.live.update(actor, id, body, meta);
  }

  @Post('live-streams/:id/start')
  @HttpCode(200)
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.liveManage)
  start(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @ReqMeta() meta: RequestMeta
  ): Promise<LiveStreamAdminView> {
    return this.live.start(actor, id, meta);
  }

  @Post('live-streams/:id/end')
  @HttpCode(200)
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.liveManage)
  end(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @ReqMeta() meta: RequestMeta
  ): Promise<LiveStreamAdminView> {
    return this.live.end(actor, id, meta);
  }

  @Delete('live-streams/:id')
  @HttpCode(204)
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.liveManage)
  async remove(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: DeleteReasonDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<void> {
    await this.live.remove(actor, id, body.reason, meta);
  }
}

@Module({
  imports: [ContentModule],
  controllers: [LiveStreamsController],
  providers: [LiveStreamsService]
})
export class LiveStreamsModule {}
