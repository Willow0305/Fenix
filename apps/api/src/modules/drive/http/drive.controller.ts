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
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength
} from 'class-validator';

import { AppConfig } from '../../../common/config/app-config';
import { type Page, PageQueryDto } from '../../../common/http/pagination';
import {
  CurrentPrincipal,
  type Principal,
  ReqMeta,
  type RequestMeta
} from '../../../common/http/request-context';
import { PERMISSIONS } from '../../access/domain/permission-catalog';
import { RequirePermissions } from '../../auth/http/auth.decorators';
import { DriveService, type DriveStatus, type DriveUploadRow } from '../application/drive.service';
import { DRIVE_FOLDERS, type DriveDocumentKind } from '../domain/drive-rules';
import { DriveGateway, driveGatewayFor } from '../infrastructure/drive-gateway';

class ConnectDto {
  @ApiProperty({ description: 'Código devolvido pelo Google na barra de endereço.' })
  @IsString()
  @MinLength(4)
  @MaxLength(2048)
  code!: string;

  @ApiProperty({ description: '"state" devolvido pelo Google, como foi recebido.' })
  @IsString()
  @MinLength(10)
  @MaxLength(400)
  state!: string;
}

const KINDS = Object.keys(DRIVE_FOLDERS) as DriveDocumentKind[];

class UploadsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: KINDS }) @IsOptional() @IsIn(KINDS) kind?: DriveDocumentKind;
  @ApiPropertyOptional({ description: 'Atleta, conta ou parceiro dono dos dados.' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;
  @ApiPropertyOptional({ description: 'Parte do nome do arquivo.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;
}

class RemoveUploadDto {
  @ApiProperty({ description: 'Por que a cópia sai do Drive (ex.: pedido do titular).' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;

  @ApiPropertyOptional({
    description: 'A pessoa já apagou o arquivo direto no Drive; só registra a remoção.'
  })
  @IsOptional()
  @IsBoolean()
  manual?: boolean;
}

/** Conta Google do clube para guardar documentos no Drive (DT-110). */
@ApiTags('Google Drive')
@ApiBearerAuth()
@Controller('google-drive')
export class DriveController {
  constructor(private readonly drive: DriveService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.driveSave)
  status(): Promise<DriveStatus> {
    return this.drive.status();
  }

  /** A lista tem termos assinados, comprovantes e documentos de parceiros: leitura restrita. */
  @Get('uploads')
  @RequirePermissions(PERMISSIONS.driveSave, PERMISSIONS.filesReadRestricted)
  uploads(@Query() query: UploadsQueryDto): Promise<Page<DriveUploadRow>> {
    return this.drive.uploads(query);
  }

  /** Apaga a cópia no Drive, com motivo (pedido de titular, arquivo errado; DT-112). */
  @Post('uploads/:id/removal')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.driveSave, PERMISSIONS.filesReadRestricted)
  remove(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: RemoveUploadDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<DriveUploadRow> {
    return this.drive.remove(
      actor,
      id,
      { reason: body.reason.trim(), manual: body.manual === true },
      meta
    );
  }

  @Post('authorization')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.driveConnect)
  authorization(@CurrentPrincipal() actor: Principal): { url: string } {
    return this.drive.authorizationUrl(actor);
  }

  @Post('connection')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @RequirePermissions(PERMISSIONS.driveConnect)
  connect(
    @CurrentPrincipal() actor: Principal,
    @Body() body: ConnectDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<DriveStatus> {
    return this.drive.connect(actor, body.code, body.state, meta);
  }

  @Delete('connection')
  @RequirePermissions(PERMISSIONS.driveConnect)
  disconnect(
    @CurrentPrincipal() actor: Principal,
    @ReqMeta() meta: RequestMeta
  ): Promise<DriveStatus> {
    return this.drive.disconnect(actor, meta);
  }
}

@Module({
  controllers: [DriveController],
  providers: [
    DriveService,
    { provide: DriveGateway, useFactory: driveGatewayFor, inject: [AppConfig] }
  ],
  exports: [DriveService]
})
export class DriveModule {}
