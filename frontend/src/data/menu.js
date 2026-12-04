export const menuItems = [
  {
    slug: "smoky-bbq-burger",
    name: "Smoky BBQ Brioche Burger",
    category: "Burgers",
    price: 8.70,
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800",
    ingredients:
      "Toasted brioche, chicken patty, cheddar cheese, smoky BBQ sauce and lettuce.",

    bunOptions: [
      {
        id: "standard",
        name: "Standard Brioche",
        price: 0,
        included: true
      },
      {
        id: "gluten",
        name: "Gluten-Free Bun",
        price: 1
      },
      {
        id: "charcoal",
        name: "Charcoal Artisan",
        price: 1.50
      }
    ],

    addons: [
      { id: "cheese", name: "Extra Cheddar Cheese", price: 1.20 },
      { id: "mushroom", name: "Garlic Mushrooms", price: 1.50 },
      { id: "bacon", name: "Crispy Beef Bacon", price: 2.00 },
      { id: "jalapeno", name: "Jalapeños", price: 0.80 },
      { id: "mayo", name: "Truffle Mayo Dip", price: 1.00 }
    ]
  },

  {
    slug: "truffle-pizza",
    name: "Truffle Mushroom Pizza",
    category: "Pizzas",
    price: 12.50,
    image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=800",
    ingredients: "Sourdough, mozzarella, mushrooms, truffle oil and thyme.",

    bunOptions: [
      { id: "classic", name: "Classic Sourdough", price: 0, included: true },
      { id: "thin", name: "Thin & Crispy", price: 0 },
      { id: "gluten", name: "Gluten-Free Base", price: 2 }
    ],

    addons: [
      { id: "mozzarella", name: "Extra Mozzarella", price: 1.50 },
      { id: "mushroom", name: "Extra Mushrooms", price: 1.50 },
      { id: "olives", name: "Black Olives", price: 0.80 }
    ]
  },

  {
    slug: "iced-latte",
    name: "Iced Latte",
    category: "Cold Drinks",
    price: 3.50,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=800",
    ingredients: "Double espresso, chilled milk and ice.",

    bunOptions: [
      { id: "regular", name: "Regular Milk", price: 0, included: true },
      { id: "oat", name: "Oat Milk", price: 0.70 },
      { id: "almond", name: "Almond Milk", price: 0.70 }
    ],

    addons: [
      { id: "shot", name: "Extra Espresso Shot", price: 1 },
      { id: "vanilla", name: "Vanilla Syrup", price: 0.50 }
    ]
  }
];