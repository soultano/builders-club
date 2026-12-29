CREATE TABLE "social_snapshots" (
    "id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "followers" INTEGER,
    "total_views" BIGINT,
    "views_30d" BIGINT,
    "posts_30d" INTEGER,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "social_snapshots_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "social_snapshots_channel_day_key" ON "social_snapshots"("channel", "day");
