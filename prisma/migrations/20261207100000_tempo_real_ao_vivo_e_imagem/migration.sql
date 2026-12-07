-- Tempo real (DT-116) nas tabelas da transmissão ao vivo (DT-117) e da autorização de uso de
-- imagem (DT-119), criadas depois dos gatilhos de 20261112100000 e 20261112110000. Mesmo
-- padrão: o aviso leva só o assunto (e, para o dono, o identificador), nunca dados.
-- As tabelas do Google Drive (DT-118) ganham gatilho na migração seguinte.

-- Transmissão que entra no ar, sai do ar ou muda: página pública "Ao vivo" e painel.
CREATE TRIGGER fenix_rt_live_streams AFTER INSERT OR UPDATE OR DELETE ON "live_streams"
  FOR EACH ROW EXECUTE FUNCTION fenix_notify_topic('live');

-- Autorização registrada ou retirada: ficha do atleta, aviso do Ao vivo e a conta do atleta.
CREATE TRIGGER fenix_rt_image_authorizations AFTER INSERT OR UPDATE OR DELETE ON "image_authorizations"
  FOR EACH ROW EXECUTE FUNCTION fenix_notify_topic('athletes');
CREATE TRIGGER fenix_rt_owner_image_authorizations AFTER INSERT OR UPDATE OR DELETE ON "image_authorizations"
  FOR EACH ROW EXECUTE FUNCTION fenix_notify_owner('athletes', 'athlete', 'athlete_id');
