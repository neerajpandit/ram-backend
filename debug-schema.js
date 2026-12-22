import "dotenv/config";

console.log("Starting schema debugging...");

try {
  console.log("Loading UserAuth...");
  await import("./src/models/userAuth.Model.js");
  console.log("UserAuth loaded successfully");

  console.log("Loading Member...");
  await import("./src/models/member.Model.js");
  console.log("Member loaded successfully");

  console.log("All selected schemas loaded successfully");
} catch (error) {
  console.error("SCHEMA ERROR:", error);
  console.error(error.stack);
}