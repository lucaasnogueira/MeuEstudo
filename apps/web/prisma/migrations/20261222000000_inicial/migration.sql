-- CreateTable
CREATE TABLE "Resposta" (
    "id" TEXT NOT NULL,
    "questao" TEXT NOT NULL,
    "materia" TEXT NOT NULL,
    "alternativa" INTEGER NOT NULL,
    "certa" BOOLEAN NOT NULL,
    "em" TIMESTAMP(3) NOT NULL,
    "seq" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "Resposta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Simulado" (
    "id" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "atualizadoEm" BIGINT NOT NULL,
    "seq" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "Simulado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Preferencia" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "dados" JSONB NOT NULL,
    "atualizadoEm" BIGINT NOT NULL,
    "seq" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "Preferencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Questao" (
    "id" TEXT NOT NULL,
    "dados" JSONB,
    "atualizadaEm" TIMESTAMP(3) NOT NULL,
    "seq" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "Questao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TentativaLogin" (
    "id" SERIAL NOT NULL,
    "ip" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TentativaLogin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Resposta_seq_idx" ON "Resposta"("seq");

-- CreateIndex
CREATE INDEX "Simulado_seq_idx" ON "Simulado"("seq");

-- CreateIndex
CREATE INDEX "Questao_seq_idx" ON "Questao"("seq");

-- CreateIndex
CREATE INDEX "TentativaLogin_em_idx" ON "TentativaLogin"("em");

-- Cursor da sincronização: toda inclusão ou alteração recebe um número crescente
CREATE SEQUENCE "sync_seq";
CREATE FUNCTION "marcar_seq"() RETURNS trigger AS $$
BEGIN
  NEW."seq" := nextval('sync_seq');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "seq_resposta" BEFORE INSERT OR UPDATE ON "Resposta" FOR EACH ROW EXECUTE FUNCTION "marcar_seq"();
CREATE TRIGGER "seq_simulado" BEFORE INSERT OR UPDATE ON "Simulado" FOR EACH ROW EXECUTE FUNCTION "marcar_seq"();
CREATE TRIGGER "seq_preferencia" BEFORE INSERT OR UPDATE ON "Preferencia" FOR EACH ROW EXECUTE FUNCTION "marcar_seq"();
CREATE TRIGGER "seq_questao" BEFORE INSERT OR UPDATE ON "Questao" FOR EACH ROW EXECUTE FUNCTION "marcar_seq"();
