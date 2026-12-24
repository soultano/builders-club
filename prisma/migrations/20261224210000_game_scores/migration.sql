-- CreateTable
CREATE TABLE "game_scores" (
    "tg_id" BIGINT NOT NULL,
    "game" TEXT NOT NULL,
    "board" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "best" INTEGER NOT NULL,
    "wins" INTEGER NOT NULL DEFAULT 1,
    "best_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_scores_pkey" PRIMARY KEY ("tg_id","game","board")
);

-- CreateIndex
CREATE INDEX "game_scores_game_board_best_idx" ON "game_scores"("game", "board", "best");

