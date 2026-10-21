-- 기존 행은 콘텐츠 파일과 이어지지 않은 legacy 식별자로 채운다. 이후 콘텐츠 가져오기에서 파일에 없는 레슨은 보관(ARCHIVED) 처리된다

-- DropIndex
DROP INDEX "units_track_id_sort_order_key";

-- AlterTable
ALTER TABLE "lessons" ADD COLUMN "content_hash" TEXT,
ADD COLUMN "slug" TEXT;
UPDATE "lessons" SET "slug" = 'legacy-' || "id";
ALTER TABLE "lessons" ALTER COLUMN "slug" SET NOT NULL;

-- AlterTable
ALTER TABLE "questions" ADD COLUMN "archived_at" TIMESTAMP(3),
ADD COLUMN "key" TEXT;
UPDATE "questions" SET "key" = 'legacy-' || "id";
ALTER TABLE "questions" ALTER COLUMN "key" SET NOT NULL;

-- AlterTable
ALTER TABLE "units" ADD COLUMN "slug" TEXT;
UPDATE "units" SET "slug" = 'legacy-' || "id";
ALTER TABLE "units" ALTER COLUMN "slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "lessons_slug_key" ON "lessons"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "questions_key_key" ON "questions"("key");

-- CreateIndex
CREATE INDEX "units_track_id_sort_order_idx" ON "units"("track_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "units_track_id_slug_key" ON "units"("track_id", "slug");
