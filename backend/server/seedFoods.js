import mongoose from "mongoose";
import "dotenv/config";
import Food from "./models/Food.js";

const sampleFoods = [
  {
    name: "Smoky BBQ Brioche Burger",
    description: "Premium grilled beef patty with cheddar, fresh lettuce, and smoky BBQ sauce.",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80",
    category: "Burgers",
    price: 350,
    oldPrice: 420,
    sku: "YC-BOR-01",
    prepTime: "15-20",
    station: "Grill Station A",
    available: true
  },
  {
    name: "Truffle Mushroom Pizza",
    description: "Hand-stretched pizza with roasted mushrooms, mozzarella, and truffle oil.",
    image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=600&q=80",
    category: "Pizza",
    price: 730,
    oldPrice: 850,
    sku: "YC-PIZ-02",
    prepTime: "20-25",
    station: "Stone Oven B",
    available: true
  },
  {
    name: "Classic Chicken Biryani",
    description: "Fragrant basmati rice, tender chicken and house spices.",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80",
    category: "Biryani",
    price: 250,
    oldPrice: 300,
    sku: "YC-BIR-03",
    prepTime: "20-25",
    station: "Main Kitchen",
    available: true
  },
  {
    name: "Garden Fresh Wrap",
    description: "Grilled filling, crisp greens and creamy house sauce.",
    image: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600&q=80",
    category: "Wraps & Bowls",
    price: 250,
    oldPrice: 300,
    sku: "YC-WRP-04",
    prepTime: "10-15",
    station: "Prep Station C",
    available: true
  },
  {
    name: "Chocolate Celebration Cake",
    description: "Rich chocolate layers with smooth whipped cream.",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80",
    category: "Desserts",
    price: 490,
    oldPrice: 590,
    sku: "YC-DES-05",
    prepTime: "5",
    station: "Bakery",
    available: true
  }
];

const additionalFoods = [
  {
    name: "Crispy Chicken Bucket",
    description: "Golden, seasoned chicken pieces served hot and crisp.",
    image: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&q=80",
    category: "Fried Chicken",
    price: 730,
    oldPrice: 850,
    sku: "YC-FCH-06",
    prepTime: "20-25",
    station: "Fry Station",
    available: true
  },
  {
    name: "Double Cheese Beef Burger",
    description: "A grilled beef patty layered with double cheese and house sauce.",
    image: "https://images.unsplash.com/photo-1553979459-d2229ba7433a?w=600&q=80",
    category: "Burgers",
    price: 490,
    oldPrice: 550,
    sku: "YC-BOR-07",
    prepTime: "15-20",
    station: "Grill Station A",
    available: true
  },
  {
    name: "Chicken Shawarma Wrap",
    description: "Seasoned chicken, fresh vegetables, and garlic sauce in a soft wrap.",
    image: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600&q=80",
    category: "Wraps & Bowls",
    price: 250,
    oldPrice: 300,
    sku: "YC-WRP-08",
    prepTime: "10-15",
    station: "Prep Station C",
    available: true
  },
  {
    name: "Chicken Tikka Biryani",
    description: "Fragrant rice with spiced chicken tikka and warm house spices.",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80",
    category: "Biryani",
    price: 350,
    oldPrice: 390,
    sku: "YC-BIR-09",
    prepTime: "20-25",
    station: "Main Kitchen",
    available: true
  },
  {
    name: "Chocolate Lava Cake",
    description: "Warm chocolate cake with a rich, gooey center.",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80",
    category: "Desserts",
    price: 250,
    oldPrice: 290,
    sku: "YC-DES-10",
    prepTime: "10-15",
    station: "Bakery",
    available: true
  },
  {
    name: "Iced Cafe Latte",
    description: "Chilled espresso blended with smooth milk and served over ice.",
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80",
    category: "Cafe Drinks",
    price: 220,
    oldPrice: 260,
    sku: "YC-DRK-11",
    prepTime: "5",
    station: "Cafe Bar",
    available: true
  },
  {
    name: "Mango Lassi",
    description: "A refreshing blend of ripe mango, yogurt, and a touch of sweetness.",
    image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80",
    category: "Cafe Drinks",
    price: 180,
    oldPrice: 220,
    sku: "YC-DRK-12",
    prepTime: "5",
    station: "Cafe Bar",
    available: true
  }
];

const legacyPriceUpdates = [
  { name: "Smoky BBQ Brioche Burger", previousPrice: 11.20, previousOldPrice: 13.50, price: 350, oldPrice: 420 },
  { name: "Truffle Mushroom Pizza", previousPrice: 13.40, previousOldPrice: 15.00, price: 730, oldPrice: 850 },
  { name: "Classic Chicken Biryani", previousPrice: 8.90, previousOldPrice: 11.00, price: 250, oldPrice: 300 },
  { name: "Garden Fresh Wrap", previousPrice: 7.50, previousOldPrice: 9.00, price: 250, oldPrice: 300 },
  { name: "Chocolate Celebration Cake", previousPrice: 6.50, previousOldPrice: 8.00, price: 490, oldPrice: 590 }
];

export async function seedFoods() {
  const existingFoods = await Food.exists({});
  if (existingFoods) {
    const result = await Food.bulkWrite(legacyPriceUpdates.map(item => ({
      updateOne: {
        filter: { name: item.name, price: item.previousPrice, oldPrice: item.previousOldPrice },
        update: { $set: { price: item.price, oldPrice: item.oldPrice } }
      }
    })));
    if (result.modifiedCount > 0) {
      console.log(`Updated ${result.modifiedCount} legacy menu price(s) to Tk.`);
    }

    const existingAdditionalFoods = await Food.find({
      sku: { $in: additionalFoods.map(food => food.sku) }
    }).select("sku").lean();
    const existingSkus = new Set(existingAdditionalFoods.map(food => food.sku));
    const missingFoods = additionalFoods.filter(food => !existingSkus.has(food.sku));
    if (missingFoods.length > 0) {
      await Food.insertMany(missingFoods);
      console.log(`Added ${missingFoods.length} new menu item(s).`);
    }

    console.log("Existing food menu found; keeping other menu data.");
    return;
  }

  await Food.insertMany([...sampleFoods, ...additionalFoods]);
  console.log("Yummy menu data initialized successfully!");
}