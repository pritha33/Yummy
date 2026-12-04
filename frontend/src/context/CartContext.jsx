import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("yummyCart")) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("yummyCart", JSON.stringify(items));
  }, [items]);

  // Add a food item (simple: one line per food, qty increments)
  const addItem = (food) => {
    const foodId = food._id ?? food.id;
    setItems((prev) => {
      const existing = prev.find((i) => String(i._id) === String(foodId));
      if (existing) {
        return prev.map((i) =>
          String(i._id) === String(foodId) ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          _id: foodId,
          name: food.name,
          price: food.price,
          image: food.image,
          qty: 1,
        },
      ];
    });
  };

  const removeItem = (id) =>
    setItems((prev) => prev.filter((i) => i._id !== id));

  // CartPage calls updateQuantity(id, newQty)
  const updateQuantity = (id, qty) => {
    if (qty <= 0) return removeItem(id);
    setItems((prev) => prev.map((i) => (i._id === id ? { ...i, qty } : i)));
  };

  const clearCart = () => setItems([]);

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotal,
        count,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside <CartProvider>");
  return ctx;
};