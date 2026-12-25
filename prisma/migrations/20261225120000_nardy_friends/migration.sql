ALTER TABLE "nardy_players" ADD COLUMN "friends" INTEGER NOT NULL DEFAULT 0;

UPDATE "nardy_players" p
SET "friends" = sub.n
FROM (
  SELECT "referred_by_id" AS id, COUNT(*)::int AS n
  FROM "nardy_players"
  WHERE "referred_by_id" IS NOT NULL AND "referral_credited" = true
  GROUP BY "referred_by_id"
) sub
WHERE p."id" = sub.id;
