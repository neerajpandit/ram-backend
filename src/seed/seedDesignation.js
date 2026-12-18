
import mongoose from "mongoose";
import dotenv from "dotenv";

import Designation from "../models/designations.Model.js";
import connectDB from "../database/dbConnection.js";

dotenv.config();

// --------------------------------------------------
// DESIGNATION MASTER DATA
// --------------------------------------------------

const DESIGNATIONS = [
  // ================================================
  // NATIONAL LEVEL
  // ================================================

  {
    name: "National President",
    nameHi: "राष्ट्रीय अध्यक्ष",
    code: "NATIONAL_PRESIDENT",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    description: "Head of the national party organization",
    displayOrder: 1,
  },
  {
    name: "National Working President",
    nameHi: "राष्ट्रीय कार्यकारी अध्यक्ष",
    code: "NATIONAL_WORKING_PRESIDENT",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    description: "Working President of the national organization",
    displayOrder: 2,
  },
  {
    name: "National Senior Vice President",
    nameHi: "राष्ट्रीय वरिष्ठ उपाध्यक्ष",
    code: "NATIONAL_SENIOR_VICE_PRESIDENT",
    level: "NATIONAL",
    maxMembers: 3,
    tenureMonths: 36,
    displayOrder: 3,
  },
  {
    name: "National Vice President",
    nameHi: "राष्ट्रीय उपाध्यक्ष",
    code: "NATIONAL_VICE_PRESIDENT",
    level: "NATIONAL",
    maxMembers: 10,
    tenureMonths: 36,
    displayOrder: 4,
  },
  {
    name: "National General Secretary",
    nameHi: "राष्ट्रीय महासचिव",
    code: "NATIONAL_GENERAL_SECRETARY",
    level: "NATIONAL",
    maxMembers: 5,
    tenureMonths: 36,
    displayOrder: 5,
  },
  {
    name: "National Secretary",
    nameHi: "राष्ट्रीय सचिव",
    code: "NATIONAL_SECRETARY",
    level: "NATIONAL",
    maxMembers: 10,
    tenureMonths: 36,
    displayOrder: 6,
  },
  {
    name: "National Organization Secretary",
    nameHi: "राष्ट्रीय संगठन मंत्री",
    code: "NATIONAL_ORGANIZATION_SECRETARY",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 7,
  },
  {
    name: "National Joint Organization Secretary",
    nameHi: "राष्ट्रीय सह संगठन मंत्री",
    code: "NATIONAL_JOINT_ORGANIZATION_SECRETARY",
    level: "NATIONAL",
    maxMembers: 2,
    tenureMonths: 36,
    displayOrder: 8,
  },
  {
    name: "National Treasurer",
    nameHi: "राष्ट्रीय कोषाध्यक्ष",
    code: "NATIONAL_TREASURER",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 9,
  },
  {
    name: "National Joint Treasurer",
    nameHi: "राष्ट्रीय सह कोषाध्यक्ष",
    code: "NATIONAL_JOINT_TREASURER",
    level: "NATIONAL",
    maxMembers: 2,
    tenureMonths: 36,
    displayOrder: 10,
  },
  {
    name: "National Spokesperson",
    nameHi: "राष्ट्रीय प्रवक्ता",
    code: "NATIONAL_SPOKESPERSON",
    level: "NATIONAL",
    maxMembers: 5,
    tenureMonths: 36,
    displayOrder: 11,
  },
  {
    name: "National Media In-charge",
    nameHi: "राष्ट्रीय मीडिया प्रभारी",
    code: "NATIONAL_MEDIA_INCHARGE",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 12,
  },
  {
    name: "National IT and Social Media In-charge",
    nameHi: "राष्ट्रीय आईटी एवं सोशल मीडिया प्रभारी",
    code: "NATIONAL_IT_SOCIAL_MEDIA_INCHARGE",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 13,
  },
  {
    name: "National Office Secretary",
    nameHi: "राष्ट्रीय कार्यालय सचिव",
    code: "NATIONAL_OFFICE_SECRETARY",
    level: "NATIONAL",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 14,
  },
  {
    name: "National Executive Committee Member",
    nameHi: "राष्ट्रीय कार्यकारिणी सदस्य",
    code: "NATIONAL_EXECUTIVE_MEMBER",
    level: "NATIONAL",
    maxMembers: 50,
    tenureMonths: 36,
    displayOrder: 15,
  },

  // ================================================
  // DISTRICT LEVEL
  // ================================================

  {
    name: "District President",
    nameHi: "जिलाध्यक्ष",
    code: "DISTRICT_PRESIDENT",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    description: "Head of the district party organization",
    displayOrder: 1,
  },
  {
    name: "District Working President",
    nameHi: "जिला कार्यकारी अध्यक्ष",
    code: "DISTRICT_WORKING_PRESIDENT",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 2,
  },
  {
    name: "District Senior Vice President",
    nameHi: "जिला वरिष्ठ उपाध्यक्ष",
    code: "DISTRICT_SENIOR_VICE_PRESIDENT",
    level: "DISTRICT",
    maxMembers: 2,
    tenureMonths: 36,
    displayOrder: 3,
  },
  {
    name: "District Vice President",
    nameHi: "जिला उपाध्यक्ष",
    code: "DISTRICT_VICE_PRESIDENT",
    level: "DISTRICT",
    maxMembers: 5,
    tenureMonths: 36,
    displayOrder: 4,
  },
  {
    name: "District General Secretary",
    nameHi: "जिला महासचिव",
    code: "DISTRICT_GENERAL_SECRETARY",
    level: "DISTRICT",
    maxMembers: 3,
    tenureMonths: 36,
    displayOrder: 5,
  },
  {
    name: "District Secretary",
    nameHi: "जिला सचिव",
    code: "DISTRICT_SECRETARY",
    level: "DISTRICT",
    maxMembers: 5,
    tenureMonths: 36,
    displayOrder: 6,
  },
  {
    name: "District Organization Secretary",
    nameHi: "जिला संगठन मंत्री",
    code: "DISTRICT_ORGANIZATION_SECRETARY",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 7,
  },
  {
    name: "District Joint Organization Secretary",
    nameHi: "जिला सह संगठन मंत्री",
    code: "DISTRICT_JOINT_ORGANIZATION_SECRETARY",
    level: "DISTRICT",
    maxMembers: 2,
    tenureMonths: 36,
    displayOrder: 8,
  },
  {
    name: "District Treasurer",
    nameHi: "जिला कोषाध्यक्ष",
    code: "DISTRICT_TREASURER",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 9,
  },
  {
    name: "District Joint Treasurer",
    nameHi: "जिला सह कोषाध्यक्ष",
    code: "DISTRICT_JOINT_TREASURER",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 10,
  },
  {
    name: "District Spokesperson",
    nameHi: "जिला प्रवक्ता",
    code: "DISTRICT_SPOKESPERSON",
    level: "DISTRICT",
    maxMembers: 3,
    tenureMonths: 36,
    displayOrder: 11,
  },
  {
    name: "District Media In-charge",
    nameHi: "जिला मीडिया प्रभारी",
    code: "DISTRICT_MEDIA_INCHARGE",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 12,
  },
  {
    name: "District IT and Social Media In-charge",
    nameHi: "जिला आईटी एवं सोशल मीडिया प्रभारी",
    code: "DISTRICT_IT_SOCIAL_MEDIA_INCHARGE",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 13,
  },
  {
    name: "District Office Secretary",
    nameHi: "जिला कार्यालय सचिव",
    code: "DISTRICT_OFFICE_SECRETARY",
    level: "DISTRICT",
    maxMembers: 1,
    tenureMonths: 36,
    displayOrder: 14,
  },
  {
    name: "District Executive Committee Member",
    nameHi: "जिला कार्यकारिणी सदस्य",
    code: "DISTRICT_EXECUTIVE_MEMBER",
    level: "DISTRICT",
    maxMembers: 25,
    tenureMonths: 36,
    displayOrder: 15,
  },
];

// --------------------------------------------------
// SEED DESIGNATIONS
// --------------------------------------------------

const seedDesignations = async () => {
  try {
    await connectDB();

    const createdBy = process.env.SEED_CREATED_BY || "6b1a72a71bf65157c6281cab";

    if (!createdBy || !mongoose.isValidObjectId(createdBy)) {
      throw new Error(
        "Please provide a valid SEED_CREATED_BY in your environment"
      );
    }

    let insertedCount = 0;
    let existingCount = 0;

    for (const item of DESIGNATIONS) {
      const result = await Designation.updateOne(
        { code: item.code },
        {
          $setOnInsert: {
            ...item,
            isActive: true,
            createdBy: new mongoose.Types.ObjectId(createdBy),
          },
        },
        { upsert: true }
      );

      if (result.upsertedCount > 0) {
        insertedCount++;
        console.log(`Created: ${item.code}`);
      } else {
        existingCount++;
        console.log(`Already exists: ${item.code}`);
      }
    }

    console.log("\n================================");
    console.log("DESIGNATION SEED COMPLETED");
    console.log("================================");
    console.log(`Total designations: ${DESIGNATIONS.length}`);
    console.log(`Newly inserted: ${insertedCount}`);
    console.log(`Already existing: ${existingCount}`);
    console.log("================================\n");

  } catch (error) {
    console.error("Designation Seed Error:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDesignations();
