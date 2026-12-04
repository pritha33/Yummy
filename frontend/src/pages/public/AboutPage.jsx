import { useEffect } from "react";

export default function AboutPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  return (
    <main className="ym-page about-page" style={{ maxWidth: "900px" }}>
      <header style={{ marginBottom: "24px" }}>
        <span className="eyebrow">ABOUT YUMMY</span>
        <h1>Good food, made easy.</h1>
        <p style={{ color: "#64748b", lineHeight: 1.7 }}>
          Yummy is an online food ordering service for discovering meals and cafe
          favourites, placing an order, and following its progress to delivery.
        </p>
      </header>

      <section className="ym-tracking-card">
        <h2>What you can do with Yummy</h2>
        <p>
          Browse available dishes, add your choices to the cart, and provide the
          delivery details needed to place an order. Checkout is cash on delivery,
          and the total—including the Tk 60 delivery fee—is shown before you
          confirm.
        </p>
      </section>

      <section className="ym-tracking-card">
        <h2>How ordering works</h2>
        <ol style={{ paddingLeft: "22px", lineHeight: 1.8, color: "#64748b" }}>
          <li>Explore the menu and add food items to your cart.</li>
          <li>Enter your name, phone number, and delivery address.</li>
          <li>Place your cash-on-delivery order and follow its status.</li>
        </ol>
      </section>

      <section className="ym-tracking-card">
        <h2>Order updates</h2>
        <p>
          Your order page shows updates as the kitchen confirms and prepares
          your food, marks it ready, and hands it to a delivery partner. You can
          continue checking its progress until it is delivered.
        </p>
      </section>

    </main>
  );
}
