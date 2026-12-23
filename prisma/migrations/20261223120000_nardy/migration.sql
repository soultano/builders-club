-- CreateTable
CREATE TABLE "nardy_players" (
    "id" TEXT NOT NULL,
    "tg_id" BIGINT NOT NULL,
    "username" TEXT,
    "first_name" TEXT NOT NULL,
    "lang" TEXT,
    "photo_url" TEXT,
    "city" TEXT,
    "country" TEXT,
    "rating" INTEGER NOT NULL DEFAULT 1000,
    "games" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "best_streak" INTEGER NOT NULL DEFAULT 0,
    "referred_by_id" TEXT,
    "referral_credited" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nardy_players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nardy_games" (
    "id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "bot_level" INTEGER,
    "status" TEXT NOT NULL,
    "code" TEXT,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "white_id" TEXT,
    "black_id" TEXT,
    "state" JSONB NOT NULL,
    "events" JSONB,
    "version" INTEGER NOT NULL DEFAULT 0,
    "turn_started_at" TIMESTAMP(3),
    "winner_color" INTEGER,
    "win_points" INTEGER,
    "rating_delta" JSONB,
    "ad_claimed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "nardy_games_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "nardy_players_tg_id_key" ON "nardy_players"("tg_id");

-- CreateIndex
CREATE INDEX "nardy_players_rating_idx" ON "nardy_players"("rating");

-- CreateIndex
CREATE INDEX "nardy_players_city_rating_idx" ON "nardy_players"("city", "rating");

-- CreateIndex
CREATE INDEX "nardy_players_country_rating_idx" ON "nardy_players"("country", "rating");

-- CreateIndex
CREATE UNIQUE INDEX "nardy_games_code_key" ON "nardy_games"("code");

-- CreateIndex
CREATE INDEX "nardy_games_status_is_public_created_at_idx" ON "nardy_games"("status", "is_public", "created_at");

-- CreateIndex
CREATE INDEX "nardy_games_white_id_status_idx" ON "nardy_games"("white_id", "status");

-- CreateIndex
CREATE INDEX "nardy_games_black_id_status_idx" ON "nardy_games"("black_id", "status");

-- AddForeignKey
ALTER TABLE "nardy_players" ADD CONSTRAINT "nardy_players_referred_by_id_fkey" FOREIGN KEY ("referred_by_id") REFERENCES "nardy_players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nardy_games" ADD CONSTRAINT "nardy_games_white_id_fkey" FOREIGN KEY ("white_id") REFERENCES "nardy_players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nardy_games" ADD CONSTRAINT "nardy_games_black_id_fkey" FOREIGN KEY ("black_id") REFERENCES "nardy_players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

