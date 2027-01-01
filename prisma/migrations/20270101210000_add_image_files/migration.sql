-- CreateTable
CREATE TABLE "ImageFile" (
    "name" TEXT NOT NULL,
    "content" BYTEA NOT NULL,

    CONSTRAINT "ImageFile_pkey" PRIMARY KEY ("name")
);
