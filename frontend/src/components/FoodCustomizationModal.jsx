import React, { useState } from "react";
import { resolveImageUrl } from "../utils/imageUrl";

export default function FoodCustomizationModal({
  food,
  onClose,
  onAdd
}) {
  const [bun, setBun] = useState(
    food.bunOptions.find(x => x.included)?.id ||
    food.bunOptions[0].id
  );

  const [addons, setAddons] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const selectedBun = food.bunOptions.find(x => x.id === bun);

  const selectedAddons = food.addons.filter(
    x => addons.includes(x.id)
  );

  const extraPrice = selectedAddons.reduce(
    (sum, x) => sum + x.price,
    0
  );

  const unitPrice =
    food.price + selectedBun.price + extraPrice;

  const toggleAddon = (id) => {
    setAddons(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : [...prev, id]
    );
  };

  const addToCart = () => {
    onAdd({
      foodSlug: food.slug,
      name: food.name,
      image: food.image,
      basePrice: food.price,
      unitPrice,
      bunId: bun,
      bunName: selectedBun.name,
      addonIds: addons,
      addonNames: selectedAddons.map(x => x.name),
      quantity,
      note
    });

    onClose();
  };

  return (
    <div className="ym-overlay" onClick={onClose}>
      <div
        className="ym-custom-modal"
        onClick={e => e.stopPropagation()}
      >
        <div className="ym-custom-head">
          <img src={resolveImageUrl(food.image)} alt={food.name} />

          <div>
            <h2>{food.name}</h2>
            <p>Customize your favourite meal</p>
          </div>

          <button onClick={onClose}>×</button>
        </div>

        <div className="ym-inclusion">
          <b>Standard Inclusions</b>
          <p>{food.ingredients}</p>
        </div>

        <h3>1. Choose Your Recipe</h3>

        {food.bunOptions.map(option => (
          <label className="ym-addon" key={option.id}>
            <input
              type="radio"
              name="bun"
              checked={bun === option.id}
              onChange={() => setBun(option.id)}
            />

            {option.name}

            <strong>
              {option.price === 0
                ? "Included"
                : `+Tk ${option.price.toFixed(2)}`}
            </strong>
          </label>
        ))}

        <h3>2. Extra Add-ons & Sauces</h3>

        {food.addons.map(option => (
          <label className="ym-addon" key={option.id}>
            <input
              type="checkbox"
              checked={addons.includes(option.id)}
              onChange={() => toggleAddon(option.id)}
            />

            {option.name}

            <strong>
              +Tk {option.price.toFixed(2)}
            </strong>
          </label>
        ))}

        <h3>3. Kitchen Special Note</h3>

        <textarea
          placeholder="Any special instructions?"
          value={note}
          onChange={e => setNote(e.target.value)}
        />

        <div className="ym-custom-footer">
          <div className="ym-qty">
            <button onClick={() =>
              setQuantity(Math.max(1, quantity - 1))
            }>−</button>

            {quantity}

            <button onClick={() =>
              setQuantity(quantity + 1)
            }>+</button>
          </div>

          <button className="ym-add-button" onClick={addToCart}>
            Add to Basket — Tk
            {(unitPrice * quantity).toFixed(2)}
          </button>
        </div>
      </div>
    </div>
  );
}