-- CreateTable
CREATE TABLE "xpromo_plays" (
    "tg_id" BIGINT NOT NULL,
    "game" TEXT NOT NULL,
    "rounds" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT,
    "first_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xpromo_plays_pkey" PRIMARY KEY ("tg_id","game")
);

-- CreateTable
CREATE TABLE "xpromo_claims" (
    "tg_id" BIGINT NOT NULL,
    "game" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xpromo_claims_pkey" PRIMARY KEY ("tg_id","game","target")
);

-- CreateIndex
CREATE INDEX "xpromo_plays_game_source_idx" ON "xpromo_plays"("game", "source");
