-- Transmissão ao vivo de jogos (DT-109) e documentos salvos no Google Drive (DT-110).
-- CreateEnum
CREATE TYPE "LiveStreamStatus" AS ENUM ('SCHEDULED', 'LIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "GoogleDriveConnectionStatus" AS ENUM ('ACTIVE', 'NEEDS_RECONNECT', 'DISCONNECTED');

-- CreateEnum
CREATE TYPE "GoogleDriveDocumentKind" AS ENUM ('ACCOUNTABILITY_REPORT', 'REPORT_CSV', 'FINANCIAL_ATTACHMENT');

-- CreateTable
CREATE TABLE "live_streams" (
    "id" UUID NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "youtube_video_id" VARCHAR(11) NOT NULL,
    "status" "LiveStreamStatus" NOT NULL DEFAULT 'SCHEDULED',
    "event_id" UUID,
    "scheduled_for" TIMESTAMPTZ(6),
    "started_at" TIMESTAMPTZ(6),
    "ended_at" TIMESTAMPTZ(6),
    "announced_at" TIMESTAMPTZ(6),
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "live_streams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "google_drive_connections" (
    "id" UUID NOT NULL,
    "account_email" VARCHAR(320) NOT NULL,
    "refresh_token_encrypted" TEXT,
    "status" "GoogleDriveConnectionStatus" NOT NULL DEFAULT 'ACTIVE',
    "folder_ids" JSONB NOT NULL DEFAULT '{}',
    "connected_by_id" UUID,
    "connected_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "disconnected_by_id" UUID,
    "disconnected_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "google_drive_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "google_drive_uploads" (
    "id" UUID NOT NULL,
    "connection_id" UUID NOT NULL,
    "kind" "GoogleDriveDocumentKind" NOT NULL,
    "source_ref" VARCHAR(200) NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(150) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "checksum_sha256" CHAR(64) NOT NULL,
    "drive_file_id" VARCHAR(200) NOT NULL,
    "web_view_link" VARCHAR(500),
    "uploaded_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "google_drive_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "live_streams_status_deleted_at_started_at_idx" ON "live_streams"("status", "deleted_at", "started_at");

-- CreateIndex
CREATE INDEX "live_streams_event_id_idx" ON "live_streams"("event_id");

-- CreateIndex
CREATE INDEX "google_drive_connections_status_idx" ON "google_drive_connections"("status");

-- CreateIndex
CREATE INDEX "google_drive_uploads_connection_id_checksum_sha256_idx" ON "google_drive_uploads"("connection_id", "checksum_sha256");

-- CreateIndex
CREATE INDEX "google_drive_uploads_kind_source_ref_idx" ON "google_drive_uploads"("kind", "source_ref");

-- CreateIndex
CREATE INDEX "google_drive_uploads_created_at_idx" ON "google_drive_uploads"("created_at");

-- AddForeignKey
ALTER TABLE "live_streams" ADD CONSTRAINT "live_streams_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_streams" ADD CONSTRAINT "live_streams_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "google_drive_connections" ADD CONSTRAINT "google_drive_connections_connected_by_id_fkey" FOREIGN KEY ("connected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "google_drive_connections" ADD CONSTRAINT "google_drive_connections_disconnected_by_id_fkey" FOREIGN KEY ("disconnected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "google_drive_uploads" ADD CONSTRAINT "google_drive_uploads_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "google_drive_connections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "google_drive_uploads" ADD CONSTRAINT "google_drive_uploads_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Código do vídeo do YouTube: 11 caracteres de base64url.
ALTER TABLE "live_streams" ADD CONSTRAINT "live_streams_youtube_video_id_format"
  CHECK ("youtube_video_id" ~ '^[A-Za-z0-9_-]{11}$');

-- Datas coerentes com a situação: agendada sem início, no ar sem fim, encerrada com os dois.
ALTER TABLE "live_streams" ADD CONSTRAINT "live_streams_status_dates"
  CHECK (
    ("status" = 'SCHEDULED' AND "started_at" IS NULL AND "ended_at" IS NULL)
    OR ("status" = 'LIVE' AND "started_at" IS NOT NULL AND "ended_at" IS NULL)
    OR ("status" = 'ENDED' AND "started_at" IS NOT NULL AND "ended_at" IS NOT NULL AND "ended_at" >= "started_at")
  );

-- Uma transmissão no ar por vez.
CREATE UNIQUE INDEX "live_streams_one_live" ON "live_streams" ((true))
  WHERE "status" = 'LIVE' AND "deleted_at" IS NULL;

-- Uma conta Google em uso por vez; desconectada não guarda token.
CREATE UNIQUE INDEX "google_drive_connections_one_in_use" ON "google_drive_connections" ((true))
  WHERE "status" <> 'DISCONNECTED';
ALTER TABLE "google_drive_connections" ADD CONSTRAINT "google_drive_connections_token_state"
  CHECK (
    ("status" = 'DISCONNECTED' AND "refresh_token_encrypted" IS NULL AND "disconnected_at" IS NOT NULL)
    OR ("status" <> 'DISCONNECTED' AND "refresh_token_encrypted" IS NOT NULL AND "disconnected_at" IS NULL)
  );

ALTER TABLE "google_drive_uploads" ADD CONSTRAINT "google_drive_uploads_size_positive"
  CHECK ("size_bytes" > 0);

-- O registro do que foi para o Drive é histórico: não se apaga.
CREATE FUNCTION google_drive_uploads_no_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'O registro de documentos salvos no Drive não é apagado (DT-110).';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER google_drive_uploads_no_delete
  BEFORE DELETE ON "google_drive_uploads"
  FOR EACH ROW EXECUTE FUNCTION google_drive_uploads_no_delete();
