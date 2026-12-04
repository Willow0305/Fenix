import { Controller, Get, HttpCode, Module, Param, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, Matches } from 'class-validator';
import type { Response } from 'express';

import {
  CurrentPrincipal,
  type Principal,
  ReqMeta,
  type RequestMeta
} from '../../../common/http/request-context';
import { defined } from '../../../common/util/defined';
import { PERMISSIONS } from '../../access/domain/permission-catalog';
import { RequirePermissions } from '../../auth/http/auth.decorators';
import { type DriveSaveResult, DriveService } from '../../drive/application/drive.service';
import { DriveModule } from '../../drive/http/drive.controller';
import { PartnersModule } from '../../partners/partners.module';
import { ReportsService } from '../application/reports.service';
import {
  type CashGrouping,
  type ReportDefinition,
  REPORTS,
  type ReportTable
} from '../domain/report-catalog';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class ReportQueryDto {
  @ApiPropertyOptional() @IsOptional() @Matches(DATE, { message: 'Data inválida.' }) from?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(DATE, { message: 'Data inválida.' }) to?: string;
  @ApiPropertyOptional({ enum: ['category', 'account', 'costCenter', 'origin'] })
  @IsOptional()
  @IsIn(['category', 'account', 'costCenter', 'origin'])
  groupBy?: CashGrouping;
}

/** Leitura (`reports.read`) e exportação (`reports.export`) são permissões distintas. */
@ApiTags('Relatórios')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly drive: DriveService
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.reportsRead)
  catalog(): readonly ReportDefinition[] {
    return REPORTS;
  }

  @Get(':key/csv')
  @RequirePermissions(PERMISSIONS.reportsRead, PERMISSIONS.reportsExport)
  async csv(
    @CurrentPrincipal() actor: Principal,
    @Param('key') key: string,
    @Query() query: ReportQueryDto,
    @ReqMeta() meta: RequestMeta,
    @Res() res: Response
  ): Promise<void> {
    const file = await this.reports.exportCsv(actor, key, defined(query), meta);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
    res.send(file.content);
  }

  /** "Salvar no Drive" (DT-110): o mesmo CSV da exportação, na pasta "Relatórios". */
  @Post(':key/drive')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.reportsRead, PERMISSIONS.reportsExport, PERMISSIONS.driveSave)
  async saveToDrive(
    @CurrentPrincipal() actor: Principal,
    @Param('key') key: string,
    @Query() query: ReportQueryDto,
    @ReqMeta() meta: RequestMeta
  ): Promise<DriveSaveResult> {
    const filters = defined(query);
    const file = await this.reports.buildCsv(key, filters);
    const saved = await this.drive.save(
      actor,
      {
        kind: 'REPORT_CSV',
        sourceRef: [key, filters.from ?? '', filters.to ?? '', filters.groupBy ?? ''].join(':'),
        fileName: file.fileName,
        mimeType: 'text/csv',
        content: Buffer.from(file.content, 'utf8')
      },
      meta
    );

    // Só conta como exportado depois que o arquivo chegou ao Drive.
    if (!saved.alreadySaved) {
      await this.reports.recordExport(actor, file, 'drive', meta);
    }

    return saved;
  }

  @Get(':key')
  @RequirePermissions(PERMISSIONS.reportsRead)
  run(@Param('key') key: string, @Query() query: ReportQueryDto): Promise<ReportTable> {
    return this.reports.run(key, defined(query));
  }
}

@Module({
  imports: [PartnersModule, DriveModule],
  controllers: [ReportsController],
  providers: [ReportsService]
})
export class ReportsModule {}
