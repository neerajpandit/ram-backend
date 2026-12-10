
import dotenv from "dotenv";
import mongoose from "mongoose";
import { State } from "../models/multiSchema.Model.js";

dotenv.config();

const states = [
  // 28 States
  { nameEn: "Andhra Pradesh", nameHi: "आंध्र प्रदेश", code: "IN-AP", type: "STATE" },
  { nameEn: "Arunachal Pradesh", nameHi: "अरुणाचल प्रदेश", code: "IN-AR", type: "STATE" },
  { nameEn: "Assam", nameHi: "असम", code: "IN-AS", type: "STATE" },
  { nameEn: "Bihar", nameHi: "बिहार", code: "IN-BR", type: "STATE" },
  { nameEn: "Chhattisgarh", nameHi: "छत्तीसगढ़", code: "IN-CG", type: "STATE" },
  { nameEn: "Goa", nameHi: "गोवा", code: "IN-GA", type: "STATE" },
  { nameEn: "Gujarat", nameHi: "गुजरात", code: "IN-GJ", type: "STATE" },
  { nameEn: "Haryana", nameHi: "हरियाणा", code: "IN-HR", type: "STATE" },
  { nameEn: "Himachal Pradesh", nameHi: "हिमाचल प्रदेश", code: "IN-HP", type: "STATE" },
  { nameEn: "Jharkhand", nameHi: "झारखंड", code: "IN-JH", type: "STATE" },
  { nameEn: "Karnataka", nameHi: "कर्नाटक", code: "IN-KA", type: "STATE" },
  { nameEn: "Kerala", nameHi: "केरल", code: "IN-KL", type: "STATE" },
  { nameEn: "Madhya Pradesh", nameHi: "मध्य प्रदेश", code: "IN-MP", type: "STATE" },
  { nameEn: "Maharashtra", nameHi: "महाराष्ट्र", code: "IN-MH", type: "STATE" },
  { nameEn: "Manipur", nameHi: "मणिपुर", code: "IN-MN", type: "STATE" },
  { nameEn: "Meghalaya", nameHi: "मेघालय", code: "IN-ML", type: "STATE" },
  { nameEn: "Mizoram", nameHi: "मिज़ोरम", code: "IN-MZ", type: "STATE" },
  { nameEn: "Nagaland", nameHi: "नागालैंड", code: "IN-NL", type: "STATE" },
  { nameEn: "Odisha", nameHi: "ओडिशा", code: "IN-OD", type: "STATE" },
  { nameEn: "Punjab", nameHi: "पंजाब", code: "IN-PB", type: "STATE" },
  { nameEn: "Rajasthan", nameHi: "राजस्थान", code: "IN-RJ", type: "STATE" },
  { nameEn: "Sikkim", nameHi: "सिक्किम", code: "IN-SK", type: "STATE" },
  { nameEn: "Tamil Nadu", nameHi: "तमिलनाडु", code: "IN-TN", type: "STATE" },
  { nameEn: "Telangana", nameHi: "तेलंगाना", code: "IN-TS", type: "STATE" },
  { nameEn: "Tripura", nameHi: "त्रिपुरा", code: "IN-TR", type: "STATE" },
  { nameEn: "Uttar Pradesh", nameHi: "उत्तर प्रदेश", code: "IN-UP", type: "STATE" },
  { nameEn: "Uttarakhand", nameHi: "उत्तराखंड", code: "IN-UK", type: "STATE" },
  { nameEn: "West Bengal", nameHi: "पश्चिम बंगाल", code: "IN-WB", type: "STATE" },

  // 8 Union Territories
  { nameEn: "Andaman and Nicobar Islands", nameHi: "अंडमान और निकोबार द्वीपसमूह", code: "IN-AN", type: "UT" },
  { nameEn: "Chandigarh", nameHi: "चंडीगढ़", code: "IN-CH", type: "UT" },
  { nameEn: "Dadra and Nagar Haveli and Daman and Diu", nameHi: "दादरा और नगर हवेली और दमन और दीव", code: "IN-DH", type: "UT" },
  { nameEn: "Delhi", nameHi: "दिल्ली", code: "IN-DL", type: "UT" },
  { nameEn: "Jammu and Kashmir", nameHi: "जम्मू और कश्मीर", code: "IN-JK", type: "UT" },
  { nameEn: "Ladakh", nameHi: "लद्दाख", code: "IN-LA", type: "UT" },
  { nameEn: "Lakshadweep", nameHi: "लक्षद्वीप", code: "IN-LD", type: "UT" },
  { nameEn: "Puducherry", nameHi: "पुडुचेरी", code: "IN-PY", type: "UT" },
];

const seedStates = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);

    console.log("MongoDB connected");

    const operations = states.map((state) => ({
      updateOne: {
        filter: { code: state.code },
        update: { $set: state },
        upsert: true,
      },
    }));

    const result = await State.bulkWrite(operations);

    console.log("State seeding completed successfully");
    console.log("Total records:", states.length);
    console.log("Inserted:", result.upsertedCount);
    console.log("Updated:", result.modifiedCount);
    console.log("Already existing records are preserved.");

  } catch (error) {
    console.error("State seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedStates();
