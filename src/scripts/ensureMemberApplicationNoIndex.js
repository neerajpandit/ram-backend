import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const run = async () => {
  if (!process.env.MONGODB_URI || !process.env.DB_NAME) {
    throw new Error("MONGODB_URI and DB_NAME are required in .env");
  }

  await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);
  const collection = mongoose.connection.collection("members");

  const indexes = await collection.indexes();
  const appNoIndexes = indexes.filter((idx) =>
    Object.prototype.hasOwnProperty.call(idx.key, "applicationNo")
  );

  const desired = { unique: true, sparse: true, key: { applicationNo: 1 } };

  const alreadyCorrect = appNoIndexes.some(
    (idx) => idx.unique && idx.sparse && idx.key?.applicationNo === 1
  );

  if (alreadyCorrect) {
    console.log("Sparse unique applicationNo index already present.");
    await mongoose.disconnect();
    return;
  }

  for (const idx of appNoIndexes) {
    console.log("Dropping applicationNo index for rebuild:", idx.name);
    await collection.dropIndex(idx.name);
  }

  await collection.createIndex(
    { applicationNo: 1 },
    { unique: true, sparse: true, name: "applicationNo_1" }
  );

  console.log("Sparse unique index on applicationNo is ensured.");
  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});