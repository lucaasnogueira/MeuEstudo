-- Treinos de questão discursiva: mesmo modelo de Simulado (vence a alteração mais recente)
CREATE TABLE "Discursiva" (
    "id" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "atualizadoEm" BIGINT NOT NULL,
    "seq" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "Discursiva_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Discursiva_seq_idx" ON "Discursiva"("seq");

CREATE TRIGGER "seq_discursiva" BEFORE INSERT OR UPDATE ON "Discursiva" FOR EACH ROW EXECUTE FUNCTION "marcar_seq"();
