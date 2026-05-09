-- CreateTable
CREATE TABLE "PatientRecord" (
    "id" TEXT NOT NULL,
    "water" INTEGER NOT NULL,
    "meds" BOOLEAN NOT NULL,
    "mood" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PatientRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExerciseMetric" (
    "id" TEXT NOT NULL,
    "leftArmSpeed" DOUBLE PRECISION NOT NULL,
    "rightArmSpeed" DOUBLE PRECISION NOT NULL,
    "successRate" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExerciseMetric_pkey" PRIMARY KEY ("id")
);
