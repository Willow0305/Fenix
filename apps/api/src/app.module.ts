import { Module } from '@nestjs/common';
import type { Request } from 'express';
import { ThrottlerModule } from '@nestjs/throttler';

import { CommonModule } from './common/common.module';
import { isInternalRequest } from './common/http/internal-request';
import { PostgresThrottlerStorage } from './common/http/postgres-throttler-storage';
import { HealthModule } from './health/health.module';
import { AccessModule } from './modules/access/access.module';
import { AccountabilityModule } from './modules/accountability/http/accountability.controller';
import { AuthModule } from './modules/auth/auth.module';
import { ContentModule } from './modules/content/content.module';
import { CampaignsModule } from './modules/campaigns/http/campaigns.controller';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { FinanceModule } from './modules/finance/finance.module';
import { ImageConsentModule } from './modules/image-consent/http/image-consent.controller';
import { MediaModule } from './modules/media/media.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PartnersModule } from './modules/partners/partners.module';
import { PrivacyModule } from './modules/privacy/http/privacy.controller';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { SearchModule } from './modules/search/search.module';
import { ReportsModule } from './modules/reports/http/reports.controller';
import { SettingsModule } from './modules/settings/settings.module';
import { SportsModule } from './modules/sports/sports.module';
import { StoreModule } from './modules/store/store.module';
import { MemberCardsModule } from './modules/member-cards/http/cards.controller';
import { PixModule } from './modules/pix/http/pix.controller';
import { CardPaymentModule } from './modules/card-payment/http/card.controller';
import { LiveStreamsModule } from './modules/live/http/live-streams.controller';
import { DriveModule } from './modules/drive/http/drive.controller';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [PostgresThrottlerStorage],
      useFactory: (shared: PostgresThrottlerStorage) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }],
        // Contagem no PostgreSQL, comum a todos os servidores (DT-047); `memory` só para
        // desenvolvimento com um servidor.
        ...(process.env['THROTTLE_STORE'] === 'memory' ? {} : { storage: shared }),
        // Desligável apenas fora de produção, para suítes de integração que fazem muitos logins.
        skipIf: (context) =>
          (process.env['NODE_ENV'] !== 'production' &&
            process.env['THROTTLE_DISABLED'] === 'true') ||
          isInternalRequest(context.switchToHttp().getRequest<Request>())
      })
    }),
    CommonModule,
    HealthModule,
    AuthModule,
    AccessModule,
    MediaModule,
    NotificationsModule,
    SettingsModule,
    SportsModule,
    FinanceModule,
    StoreModule,
    CampaignsModule,
    PartnersModule,
    ContentModule,
    ReportsModule,
    PrivacyModule,
    DashboardModule,
    RealtimeModule,
    SearchModule,
    MemberCardsModule,
    PixModule,
    CardPaymentModule,
    AccountabilityModule,
    LiveStreamsModule,
    DriveModule,
    ImageConsentModule
  ]
})
export class AppModule {}
