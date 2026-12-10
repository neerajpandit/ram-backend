import { District, State } from "../models/multiSchema.Model.js";
import mongoose from "mongoose";
import dotenv from "dotenv";


dotenv.config();

const districts = [
  ["Agra", "आगरा"],
  ["Aligarh", "अलीगढ़"],
  ["Ambedkar Nagar", "अम्बेडकरनगर"],
  ["Amethi", "अमेठी"],
  ["Amroha", "अमरोहा"],
  ["Auraiya", "औरैया"],
  ["Ayodhya", "अयोध्या"],
  ["Azamgarh", "आजमगढ़"],
  ["Baghpat", "बागपत"],
  ["Bahraich", "बहराइच"],
  ["Ballia", "बलिया"],
  ["Balrampur", "बलरामपुर"],
  ["Banda", "बाँदा"],
  ["Barabanki", "बाराबंकी"],
  ["Bareilly", "बरेली"],
  ["Basti", "बस्ती"],
  ["Bhadohi", "भदोही"],
  ["Bijnor", "बिजनौर"],
  ["Budaun", "बदायूँ"],
  ["Bulandshahr", "बुलन्दशहर"],
  ["Chandauli", "चन्दौली"],
  ["Chitrakoot", "चित्रकूट"],
  ["Deoria", "देवरिया"],
  ["Etah", "एटा"],
  ["Etawah", "इटावा"],
  ["Farrukhabad", "फर्रुखाबाद"],
  ["Fatehpur", "फतेहपुर"],
  ["Firozabad", "फिरोजाबाद"],
  ["Gautam Buddha Nagar", "गौतमबुद्ध नगर"],
  ["Ghaziabad", "गाजियाबाद"],
  ["Ghazipur", "गाजीपुर"],
  ["Gonda", "गोण्डा"],
  ["Gorakhpur", "गोरखपुर"],
  ["Hamirpur", "हमीरपुर"],
  ["Hapur", "हापुड़"],
  ["Hardoi", "हरदोई"],
  ["Hathras", "हाथरस"],
  ["Jalaun", "जालौन"],
  ["Jaunpur", "जौनपुर"],
  ["Jhansi", "झाँसी"],
  ["Kannauj", "कन्नौज"],
  ["Kanpur Dehat", "कानपुर देहात"],
  ["Kanpur Nagar", "कानपुर नगर"],
  ["Kasganj", "कासगंज"],
  ["Kaushambi", "कौशाम्बी"],
  ["Kushinagar", "कुशीनगर"],
  ["Lakhimpur Kheri", "लखीमपुर खीरी"],
  ["Lalitpur", "ललितपुर"],
  ["Lucknow", "लखनऊ"],
  ["Maharajganj", "महराजगंज"],
  ["Mahoba", "महोबा"],
  ["Mainpuri", "मैनपुरी"],
  ["Mathura", "मथुरा"],
  ["Mau", "मऊ"],
  ["Meerut", "मेरठ"],
  ["Mirzapur", "मीरजापुर"],
  ["Moradabad", "मुरादाबाद"],
  ["Muzaffarnagar", "मुजफ्फरनगर"],
  ["Pilibhit", "पीलीभीत"],
  ["Pratapgarh", "प्रतापगढ़"],
  ["Prayagraj", "प्रयागराज"],
  ["Raebareli", "रायबरेली"],
  ["Rampur", "रामपुर"],
  ["Saharanpur", "सहारनपुर"],
  ["Sambhal", "सम्भल"],
  ["Sant Kabir Nagar", "संत कबीर नगर"],
  ["Shahjahanpur", "शाहजहांपुर"],
  ["Shamli", "शामली"],
  ["Shravasti", "श्रावस्ती"],
  ["Siddharthnagar", "सिद्धार्थनगर"],
  ["Sitapur", "सीतापुर"],
  ["Sonbhadra", "सोनभद्र"],
  ["Sultanpur", "सुलतानपुर"],
  ["Unnao", "उन्नाव"],
  ["Varanasi", "वाराणसी"],
];
const seedUPDistricts = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI missing in .env");
    }

    await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);
    console.log("MongoDB connected");

    // Find Uttar Pradesh
    const upState = await State.findOne({
      code: "IN-UP",
    });

    if (!upState) {
      throw new Error(
        "Uttar Pradesh not found. Run the state seeder first."
      );
    }

    const operations = districts.map(([nameEn, nameHi]) => ({
      updateOne: {
        filter: { nameEn },
        update: {
          $set: {
            nameEn,
            nameHi,
            state: upState._id,
          },
        },
        upsert: true,
      },
    }));

    const result = await District.bulkWrite(operations);

    console.log("UP district seeding completed!");
    console.log("Total districts:", districts.length);
    console.log("Inserted:", result.upsertedCount);
    console.log("Updated:", result.modifiedCount);

    const total = await District.countDocuments({
      state: upState._id,
    });

    console.log("Total UP districts in database:", total);

  } catch (error) {
    console.error("District seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedUPDistricts();
