
import dotenv from "dotenv";
import mongoose from "mongoose";

import { Prakoshth } from "../models/prakoshth.Model.js";

dotenv.config();

// Names extracted from the supplied screenshots
const prakoshths = [
  ["Chiranjeev Parshuram Prakoshth", "चिरंजीव परशुराम प्रकोष्ठ"]
  ["Shri Ram Dhanush Prakoshth", "श्रीरामधनुष प्रकोष्ठ"],
  ["Shri Krishna Sudarshan Prakoshth", "श्रीकृष्णसुदर्शन प्रकोष्ठ"],
  ["Savarn Sena", "सवर्ण सेना"],
  ["Garun Sena", "गरुण सेना"],
  ["Vanar Sena", "वानर सेना"],
  ["Maharaj Khatu Shyam Prakoshth", "महाराज खाटू श्याम प्रकोष्ठ"],
  ["Danveer Bhamashah Prakoshth", "दानवीर भामाशाह प्रकोष्ठ"],
  ["Maharaj Agrasen Prakoshth", "महाराज अग्रसेन प्रकोष्ठ"],
  ["Shri Kimyut Prakoshth", "श्री किमयुत प्रकोष्ठ"],
  ["Maharana Pratap Prakoshth", "महाराणा प्रताप प्रकोष्ठ"],
  ["Bajirao Peshwa Prakoshth", "बाजीराव पेशवा प्रकोष्ठ"],
  ["Maharani Ahilyabai Holkar Prakoshth", "महारानी अहिल्याबाई होलकर प्रकोष्ठ"],
  ["Shivaji Maharaj Prakoshth", "शिवाजी महाराज प्रकोष्ठ"],
  ["Pandit Chandrashekhar Azad Tiwari Prakoshth", "पंडित चंद्रशेखर आजाद तिवारी प्रकोष्ठ"],
  ["Mahamana Madan Mohan Malaviya Prakoshth", "महामना मदन मोहन मालवीय प्रकोष्ठ"],
  ["Raja Krishnadev Rai Prakoshth", "राजा कृष्णदेव राय प्रकोष्ठ"],
  ["Ramanujan Prakoshth", "रामानुजन प्रकोष्ठ"],
  ["Netaji Subhash Chandra Bose Prakoshth", "नेताजी सुभाष चंद्र बोस प्रकोष्ठ"],
  ["Swami Vivekananda Prakoshth", "स्वामी विवेकानंद प्रकोष्ठ"],
  ["Sardar Patel Prakoshth", "सरदार पटेल प्रकोष्ठ"],
  ["Maharaja Surajmal Prakoshth", "महाराजा सूरजमल प्रकोष्ठ"],
  ["Rani Avanti Bai Lodhi Prakoshth", "रानी अवंती बाई लोधी प्रकोष्ठ"],
  ["Raja Mihir Bhoj Prakoshth", "राजा मिहिर भोज प्रकोष्ठ"],
  ["Maharaja Birsa Munda Prakoshth", "महाराजा बिरसा मुंडा प्रकोष्ठ"],
  ["Maharaja Suheldev Prakoshth", "महाराजा सुहेलदेव प्रकोष्ठ"],
  ["Maharaja Bijli Pasi Prakoshth", "महाराजा बिजली पासी प्रकोष्ठ"],
  ["Maharshi Valmiki Prakoshth", "महर्षि वाल्मीकि प्रकोष्ठ"],
  ["Veer Tejaji Prakoshth", "वीर तेजाजी प्रकोष्ठ"],
  ["Nishad Raj Prakoshth", "निषाद राज प्रकोष्ठ"],
  ["APJ Abdul Kalam Prakoshth", "एपीजे अब्दुल कलाम प्रकोष्ठ"],
  ["Fazl-e-Haq Khairabadi", "फजल-ए-हक खैराबादी"],
  ["Suraksha Prakoshth", "सुरक्षा प्रकोष्ठ"],
  ["Guru Gobind Singh Prakoshth", "गुरु गोविंद सिंह प्रकोष्ठ"],
  ["Mahavir Ji Prakoshth", "महावीर जी प्रकोष्ठ"],
  ["Gautam Buddha Prakoshth", "गौतम बुद्ध प्रकोष्ठ"],
  ["Maa Mariyam Prakoshth", "मां मरियम प्रकोष्ठ"],
  ["Maa Shabari Prakoshth", "मां शबरी प्रकोष्ठ"],
  ["Veer Bhagat Singh Rajguru Sukhdev Prakoshth", "वीर भगत सिंह, राजगुरु, सुखदेव प्रकोष्ठ"],
  ["Rani Lakshmi Bai Prakoshth", "रानी लक्ष्मी बाई प्रकोष्ठ"],
  ["Vanijya Prakoshth", "वाणिज्य प्रकोष्ठ"],
  ["Sant Ravidas Prakoshth", "संत रविदास प्रकोष्ठ"],
  ["Sant Kabir Prakoshth", "संत कबीर प्रकोष्ठ"],
  ["None of the Above", "उपरोक्त में से कोई नहीं"],
];

const seedPrakoshths = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    // Validate data
    const hindiNames = prakoshths.map((item) => item[1]);

    if (new Set(hindiNames).size !== hindiNames.length) {
      throw new Error("Duplicate Hindi names found in seed data");
    }

    await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);
    console.log("MongoDB connected successfully");

    const operations = prakoshths.map(([nameEn, nameHi]) => ({
      updateOne: {
        filter: { nameHi },
        update: {
          $set: {
            nameEn,
            nameHi,
            description: "",
            status: true,
          },
        },
        upsert: true,
      },
    }));

    const result = await Prakoshth.bulkWrite(operations);

    const savedPrakoshths = await Prakoshth.find({
      nameHi: { $in: hindiNames },
    });

    console.log("\n========== PRAKOSHHT SEED SUMMARY ==========");
    console.log("Total in seed:", prakoshths.length);
    console.log("Inserted:", result.upsertedCount);
    console.log("Updated:", result.modifiedCount);
    console.log("Verified:", savedPrakoshths.length);
    console.log("============================================");

    if (savedPrakoshths.length !== prakoshths.length) {
      throw new Error("Prakoshth verification failed");
    }

    console.log("All Prakoshths saved successfully!");

  } catch (error) {
    console.error("Prakoshth seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("MongoDB disconnected");
    }
  }
};

seedPrakoshths();
