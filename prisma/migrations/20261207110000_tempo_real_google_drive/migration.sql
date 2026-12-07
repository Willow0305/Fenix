-- Tempo real (DT-116) no Google Drive do clube (DT-118): assunto `drive`, só para quem pode
-- salvar no Drive ou conectar a conta. Toda tela do painel precisa receber o assunto dela.

-- Conta Google conectada ou desconectada.
CREATE TRIGGER fenix_rt_google_drive_connections AFTER INSERT OR UPDATE OR DELETE ON "google_drive_connections"
  FOR EACH ROW EXECUTE FUNCTION fenix_notify_topic('drive');

-- Documento salvo ou cópia apagada a pedido do titular.
CREATE TRIGGER fenix_rt_google_drive_uploads AFTER INSERT OR UPDATE OR DELETE ON "google_drive_uploads"
  FOR EACH ROW EXECUTE FUNCTION fenix_notify_topic('drive');
