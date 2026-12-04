/** Google Drive do clube (DT-110). */
export type DriveDocumentKind =
  | 'ACCOUNTABILITY_REPORT'
  | 'REPORT_CSV'
  | 'FINANCIAL_ATTACHMENT'
  | 'ATHLETE_DOCUMENT'
  | 'PAYMENT_RECEIPT'
  | 'PARTNER_DOCUMENT';

export const DRIVE_KIND_LABELS: Record<DriveDocumentKind, string> = {
  ACCOUNTABILITY_REPORT: 'Prestação de contas',
  REPORT_CSV: 'Relatório',
  FINANCIAL_ATTACHMENT: 'Comprovante do Caixa',
  ATHLETE_DOCUMENT: 'Documento de atleta',
  PAYMENT_RECEIPT: 'Comprovante de pagamento',
  PARTNER_DOCUMENT: 'Documento de parceiro'
};

export interface DriveStatus {
  /** `off`: o servidor não tem o Google configurado; `outbox`: simulação local (teste). */
  readonly mode: 'off' | 'outbox' | 'google';
  readonly connection: {
    readonly status: 'ACTIVE' | 'NEEDS_RECONNECT';
    readonly accountEmail: string;
    readonly connectedAt: string;
    readonly connectedBy: string | null;
  } | null;
}

export interface DriveSaveResult {
  readonly id: string;
  readonly fileName: string;
  readonly webViewLink: string | null;
  readonly alreadySaved: boolean;
  readonly savedAt: string;
}

export interface DriveUploadRow {
  readonly id: string;
  readonly kind: DriveDocumentKind;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly webViewLink: string | null;
  readonly uploadedBy: string | null;
  readonly createdAt: string;
  readonly currentAccount: boolean;
  /** De quem são os dados do arquivo (DT-112). */
  readonly subjectKind: 'ATHLETE' | 'USER' | 'PARTNER' | null;
  readonly subjectId: string | null;
  /** Cópia apagada do Drive; o registro do envio continua. */
  readonly removal: {
    readonly at: string;
    readonly by: string | null;
    readonly reason: string;
    readonly method: 'API' | 'MANUAL';
  } | null;
}
