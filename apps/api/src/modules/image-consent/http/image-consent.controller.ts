import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength
} from 'class-validator';
import type { Response } from 'express';

import {
  CurrentPrincipal,
  type Principal,
  ReqMeta,
  type RequestMeta
} from '../../../common/http/request-context';
import { PERMISSIONS } from '../../access/domain/permission-catalog';
import { Public, RequirePermissions } from '../../auth/http/auth.decorators';
import { type DriveSaveResult, DriveService } from '../../drive/application/drive.service';
import { DriveModule } from '../../drive/http/drive.controller';
import { sendFile } from '../../finance/http/finance.controller';
import type { IncomingFile } from '../../media/application/media.service';
import { UPLOAD_LIMITS } from '../../settings/http/settings.controller';
import {
  type AthleteImageConsent,
  ImageConsentService,
  type ImageTermView,
  type MissingImageConsent,
  type MyImageConsent
} from '../application/image-consent.service';
import { IMAGE_USES, type ImageUse, type ImageUses } from '../domain/image-consent-rules';

const asBoolean = ({ value }: { value: unknown }): unknown =>
  value === true || value === 'true' ? true : value === false || value === 'false' ? false : value;

class UsesDto {
  @ApiProperty() @Transform(asBoolean) @IsBoolean() allowsSiteAndSocial!: boolean;
  @ApiProperty() @Transform(asBoolean) @IsBoolean() allowsLiveStreams!: boolean;
  @ApiProperty() @Transform(asBoolean) @IsBoolean() allowsNameWithImage!: boolean;
}

/** Termo assinado no papel; vem em `multipart/form-data` com o arquivo em `file`. */
class GrantDto extends UsesDto {
  @ApiProperty({ description: 'Versão do termo impressa e assinada.' })
  @IsUUID()
  termVersionId!: string;

  @ApiProperty({ enum: ['ATHLETE', 'GUARDIAN'] })
  @IsIn(['ATHLETE', 'GUARDIAN'])
  signer!: 'ATHLETE' | 'GUARDIAN';

  @ApiProperty() @IsString() @MinLength(3) @MaxLength(160) signerName!: string;

  @ApiProperty({ example: '2026-12-04' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  signedOn!: string;
}

class AcceptDto extends UsesDto {
  @ApiProperty({ description: 'Versão do termo que a pessoa leu.' })
  @IsUUID()
  termVersionId!: string;
}

class RevokeDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(500) reason!: string;
}

class OwnRevokeDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

class TermDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(30_000) content!: string;
}

class MissingQueryDto {
  @ApiPropertyOptional({ enum: IMAGE_USES })
  @IsOptional()
  @IsIn([...IMAGE_USES])
  use?: ImageUse;
}

function usesOf(body: UsesDto): ImageUses {
  return {
    allowsSiteAndSocial: body.allowsSiteAndSocial,
    allowsLiveStreams: body.allowsLiveStreams,
    allowsNameWithImage: body.allowsNameWithImage
  };
}

/** Termo de autorização de uso de imagem e voz (DT-119). */
@ApiTags('Autorização de imagem')
@ApiBearerAuth()
@Controller()
export class ImageConsentController {
  constructor(
    private readonly consent: ImageConsentService,
    private readonly drive: DriveService
  ) {}

  /** Texto em vigor, para ler e imprimir antes de assinar. */
  @Public()
  @Get('public/image-authorization-term')
  publicTerm(): Promise<ImageTermView> {
    return this.consent.term();
  }

  @Put('image-authorization-term')
  @RequirePermissions(PERMISSIONS.settingsPublicManage)
  publishTerm(
    @CurrentPrincipal() actor: Principal,
    @Body() body: TermDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<ImageTermView> {
    return this.consent.publishTerm(actor, body.content, meta);
  }

  /** Atletas ativos sem autorização para um uso (padrão: transmissões). */
  @Get('image-authorizations/missing')
  @RequirePermissions(PERMISSIONS.athletesRead)
  missing(@Query() query: MissingQueryDto): Promise<MissingImageConsent> {
    return this.consent.missing(query.use ?? 'allowsLiveStreams');
  }

  @Get('athletes/:id/image-authorizations')
  @RequirePermissions(PERMISSIONS.athletesRead)
  forAthlete(@Param('id', new ParseUUIDPipe()) id: string): Promise<AthleteImageConsent> {
    return this.consent.forAthlete(id);
  }

  @Post('athletes/:id/image-authorizations')
  @ApiConsumes('multipart/form-data')
  @RequirePermissions(PERMISSIONS.athletesUpdate, PERMISSIONS.filesUpload)
  @UseInterceptors(FileInterceptor('file', UPLOAD_LIMITS))
  grant(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: GrantDto,
    @UploadedFile() file: IncomingFile | undefined,
    @ReqMeta() meta: RequestMeta
  ): Promise<AthleteImageConsent> {
    return this.consent.grant(
      actor,
      id,
      {
        termVersionId: body.termVersionId,
        signer: body.signer,
        signerName: body.signerName,
        signedOn: body.signedOn,
        uses: usesOf(body)
      },
      file,
      meta
    );
  }

  @Post('athletes/:id/image-authorizations/revocation')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.athletesUpdate)
  revoke(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: RevokeDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<AthleteImageConsent> {
    return this.consent.revoke(actor, id, body.reason, meta);
  }

  @Get('athletes/:id/image-authorizations/:authorizationId/file')
  @RequirePermissions(PERMISSIONS.athletesRead, PERMISSIONS.filesReadRestricted)
  async file(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('authorizationId', new ParseUUIDPipe()) authorizationId: string,
    @ReqMeta() meta: RequestMeta,
    @Res() res: Response
  ): Promise<void> {
    sendFile(res, await this.consent.file(actor, id, authorizationId, meta));
  }

  /** "Salvar no Drive" (DT-120): o termo assinado, na pasta "Documentos de atletas". */
  @Post('athletes/:id/image-authorizations/:authorizationId/drive')
  @HttpCode(200)
  @RequirePermissions(
    PERMISSIONS.athletesRead,
    PERMISSIONS.filesReadRestricted,
    PERMISSIONS.driveSave
  )
  async saveToDrive(
    @CurrentPrincipal() actor: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('authorizationId', new ParseUUIDPipe()) authorizationId: string,
    @ReqMeta() meta: RequestMeta
  ): Promise<DriveSaveResult> {
    const file = await this.consent.file(actor, id, authorizationId, meta);

    return this.drive.save(
      actor,
      {
        kind: 'ATHLETE_DOCUMENT',
        sourceRef: `image-authorization:${authorizationId}`,
        fileName: `autorizacao-de-imagem-${file.fileName}`,
        mimeType: file.mimeType,
        content: file.content,
        subject: { kind: 'ATHLETE', id }
      },
      meta
    );
  }

  // ----- Área do atleta -----

  @Get('me/image-authorization')
  mine(@CurrentPrincipal() principal: Principal): Promise<MyImageConsent> {
    return this.consent.mine(principal.userId);
  }

  @Post('me/image-authorization')
  @HttpCode(200)
  accept(
    @CurrentPrincipal() principal: Principal,
    @Body() body: AcceptDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<MyImageConsent> {
    return this.consent.acceptMine(
      principal,
      { termVersionId: body.termVersionId, uses: usesOf(body) },
      meta
    );
  }

  @Post('me/image-authorization/revocation')
  @HttpCode(200)
  revokeMine(
    @CurrentPrincipal() principal: Principal,
    @Body() body: OwnRevokeDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<MyImageConsent> {
    return this.consent.revokeMine(principal, body.reason, meta);
  }
}

@Module({
  imports: [DriveModule],
  controllers: [ImageConsentController],
  providers: [ImageConsentService]
})
export class ImageConsentModule {}
