-- Termo de autorização de uso de imagem e voz (DT-111) e mais documentos no Google Drive,
-- com remoção da cópia a pedido do titular (DT-112, PEN-077).

-- AlterEnum
ALTER TYPE "LegalDocumentKind" ADD VALUE 'IMAGE_AUTHORIZATION';

-- AlterEnum
ALTER TYPE "GoogleDriveDocumentKind" ADD VALUE 'ATHLETE_DOCUMENT';
ALTER TYPE "GoogleDriveDocumentKind" ADD VALUE 'PAYMENT_RECEIPT';
ALTER TYPE "GoogleDriveDocumentKind" ADD VALUE 'PARTNER_DOCUMENT';

-- CreateEnum
CREATE TYPE "ImageAuthorizationSigner" AS ENUM ('ATHLETE', 'GUARDIAN');

-- CreateEnum
CREATE TYPE "ImageAuthorizationMethod" AS ENUM ('SIGNED_PAPER', 'ONLINE');

-- AlterTable
ALTER TABLE "google_drive_uploads"
  ADD COLUMN "subject_kind" VARCHAR(20),
  ADD COLUMN "subject_id" UUID,
  ADD COLUMN "removed_at" TIMESTAMPTZ(6),
  ADD COLUMN "removed_by_id" UUID,
  ADD COLUMN "removal_reason" VARCHAR(500),
  ADD COLUMN "removal_method" VARCHAR(10);

-- CreateTable
CREATE TABLE "image_authorizations" (
    "id" UUID NOT NULL,
    "athlete_id" UUID NOT NULL,
    "term_version_id" UUID NOT NULL,
    "signer" "ImageAuthorizationSigner" NOT NULL,
    "method" "ImageAuthorizationMethod" NOT NULL,
    "signer_name" VARCHAR(160) NOT NULL,
    "signed_on" DATE NOT NULL,
    "allows_site_and_social" BOOLEAN NOT NULL,
    "allows_live_streams" BOOLEAN NOT NULL,
    "allows_name_with_image" BOOLEAN NOT NULL,
    "document_id" UUID,
    "recorded_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by_id" UUID,
    "revoke_reason" VARCHAR(500),

    CONSTRAINT "image_authorizations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "image_authorizations_document_id_key" ON "image_authorizations"("document_id");

-- CreateIndex
CREATE INDEX "image_authorizations_athlete_id_created_at_idx" ON "image_authorizations"("athlete_id", "created_at");

-- CreateIndex
CREATE INDEX "image_authorizations_revoked_at_idx" ON "image_authorizations"("revoked_at");

-- CreateIndex
CREATE INDEX "google_drive_uploads_subject_kind_subject_id_idx" ON "google_drive_uploads"("subject_kind", "subject_id");

-- AddForeignKey
ALTER TABLE "google_drive_uploads" ADD CONSTRAINT "google_drive_uploads_removed_by_id_fkey" FOREIGN KEY ("removed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_athlete_id_fkey" FOREIGN KEY ("athlete_id") REFERENCES "athletes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_term_version_id_fkey" FOREIGN KEY ("term_version_id") REFERENCES "legal_document_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "athlete_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_revoked_by_id_fkey" FOREIGN KEY ("revoked_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Uma autorização em vigor por atleta.
CREATE UNIQUE INDEX "image_authorizations_one_active"
  ON "image_authorizations"("athlete_id") WHERE "revoked_at" IS NULL;

-- Autorização sem nenhum uso não é autorização (LGPD, art. 8º, § 4º: finalidade determinada).
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_some_use"
  CHECK ("allows_site_and_social" OR "allows_live_streams" OR "allows_name_with_image");

-- Papel assinado tem cópia; aceite pela conta é só do próprio atleta maior, sem cópia.
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_method_evidence"
  CHECK (
    ("method" = 'SIGNED_PAPER' AND "document_id" IS NOT NULL)
    OR ("method" = 'ONLINE' AND "document_id" IS NULL AND "signer" = 'ATHLETE')
  );

-- Revogação: instante e motivo juntos.
ALTER TABLE "image_authorizations" ADD CONSTRAINT "image_authorizations_revocation"
  CHECK (("revoked_at" IS NULL) = ("revoke_reason" IS NULL));

-- Prova da autorização: não se apaga; só a revogação é preenchida, uma vez.
CREATE FUNCTION image_authorizations_guard() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Autorização de uso de imagem não é apagada (DT-111).';
  END IF;

  -- Quem registrou ou revogou pode virar nulo (conta excluída); o resto não muda.
  IF (OLD."revoked_at" IS NOT NULL AND (
        NEW."revoked_at" IS DISTINCT FROM OLD."revoked_at"
        OR NEW."revoke_reason" IS DISTINCT FROM OLD."revoke_reason"))
     OR NEW."athlete_id" IS DISTINCT FROM OLD."athlete_id"
     OR NEW."term_version_id" IS DISTINCT FROM OLD."term_version_id"
     OR NEW."signer" IS DISTINCT FROM OLD."signer"
     OR NEW."method" IS DISTINCT FROM OLD."method"
     OR NEW."signer_name" IS DISTINCT FROM OLD."signer_name"
     OR NEW."signed_on" IS DISTINCT FROM OLD."signed_on"
     OR NEW."allows_site_and_social" IS DISTINCT FROM OLD."allows_site_and_social"
     OR NEW."allows_live_streams" IS DISTINCT FROM OLD."allows_live_streams"
     OR NEW."allows_name_with_image" IS DISTINCT FROM OLD."allows_name_with_image"
     OR NEW."document_id" IS DISTINCT FROM OLD."document_id"
     OR NEW."created_at" IS DISTINCT FROM OLD."created_at" THEN
    RAISE EXCEPTION 'Autorização de uso de imagem só recebe a revogação, uma vez (DT-111).';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER image_authorizations_guard
  BEFORE UPDATE OR DELETE ON "image_authorizations"
  FOR EACH ROW EXECUTE FUNCTION image_authorizations_guard();

-- Remoção da cópia no Drive: instante, motivo e forma juntos.
ALTER TABLE "google_drive_uploads" ADD CONSTRAINT "google_drive_uploads_removal"
  CHECK (
    ("removed_at" IS NULL AND "removal_reason" IS NULL AND "removal_method" IS NULL)
    OR ("removed_at" IS NOT NULL AND "removal_reason" IS NOT NULL
        AND "removal_method" IN ('API', 'MANUAL'))
  );

ALTER TABLE "google_drive_uploads" ADD CONSTRAINT "google_drive_uploads_subject"
  CHECK (("subject_kind" IS NULL) = ("subject_id" IS NULL)
         AND ("subject_kind" IS NULL OR "subject_kind" IN ('ATHLETE', 'USER', 'PARTNER')));

-- O registro do envio não é reescrito: só a remoção da cópia é preenchida, uma vez.
CREATE FUNCTION google_drive_uploads_no_rewrite() RETURNS trigger AS $$
BEGIN
  IF (OLD."removed_at" IS NOT NULL AND (
        NEW."removed_at" IS DISTINCT FROM OLD."removed_at"
        OR NEW."removal_reason" IS DISTINCT FROM OLD."removal_reason"
        OR NEW."removal_method" IS DISTINCT FROM OLD."removal_method"))
     OR NEW."connection_id" IS DISTINCT FROM OLD."connection_id"
     OR NEW."kind" IS DISTINCT FROM OLD."kind"
     OR NEW."source_ref" IS DISTINCT FROM OLD."source_ref"
     OR NEW."file_name" IS DISTINCT FROM OLD."file_name"
     OR NEW."mime_type" IS DISTINCT FROM OLD."mime_type"
     OR NEW."size_bytes" IS DISTINCT FROM OLD."size_bytes"
     OR NEW."checksum_sha256" IS DISTINCT FROM OLD."checksum_sha256"
     OR NEW."drive_file_id" IS DISTINCT FROM OLD."drive_file_id"
     OR NEW."web_view_link" IS DISTINCT FROM OLD."web_view_link"
     OR NEW."subject_kind" IS DISTINCT FROM OLD."subject_kind"
     OR NEW."subject_id" IS DISTINCT FROM OLD."subject_id"
     OR NEW."created_at" IS DISTINCT FROM OLD."created_at" THEN
    RAISE EXCEPTION 'O registro do documento salvo no Drive só recebe a remoção, uma vez (DT-112).';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER google_drive_uploads_no_rewrite
  BEFORE UPDATE ON "google_drive_uploads"
  FOR EACH ROW EXECUTE FUNCTION google_drive_uploads_no_rewrite();
